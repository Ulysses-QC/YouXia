using System.Net;
using System.Net.Http;
using System.Text.Json;
using System.Text.RegularExpressions;
using static PlayShelf.IO;

namespace PlayShelf;

internal sealed record MediaSet
{
    public int Steam { get; init; }
    public long Required { get; init; }
    public string Basis { get; init; } = "";
    public string[] Shots { get; init; } = [];
    public Recording[] Films { get; init; } = [];
    public long Updated { get; init; }
}

internal static class GameMedia
{
    private static readonly HttpClient Network = new(new HttpClientHandler
    {
        UseCookies = false,
        AllowAutoRedirect = false,
        AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate | DecompressionMethods.Brotli
    })
    { Timeout = TimeSpan.FromSeconds(12) };

    static readonly string CacheFolder = Here("实机资料");
    static readonly object Gate = new();
    static readonly Dictionary<string, MediaSet> Memory = new();
    static string CachePath(string id) => Path.Combine(CacheFolder, "m_" + StrId(id) + ".json");

    internal static async Task<byte[]> Fetch(string url, int limit, CancellationToken token)
    {
        var uri = new Uri(url);
        if (uri.Scheme != "https" || !uri.IsDefaultPort || uri.Host is not ("www.youtube.com" or "store.steampowered.com"))
            throw new InvalidDataException("Unexpected media origin");
        using var request = new HttpRequestMessage(HttpMethod.Get, uri);
        request.Headers.UserAgent.ParseAdd("YouXia/1.1 (+https://github.com/Ulysses-QC/YouXia)");
        request.Headers.AcceptLanguage.ParseAdd("en-US,en;q=0.8");
        using var response = await Network.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, token);
        response.EnsureSuccessStatusCode();
        if ((int)response.StatusCode >= 300 || response.Content.Headers.ContentLength > limit)
            throw new InvalidDataException("Unexpected metadata");
        using var buffer = new MemoryStream();
        await using var body = await response.Content.ReadAsStreamAsync(token);
        byte[] bytes = new byte[32768];
        int n;
        while ((n = await body.ReadAsync(bytes, token)) > 0)
        {
            if (buffer.Length + n > limit) throw new InvalidDataException("Too much metadata");
            buffer.Write(bytes, 0, n);
        }
        return buffer.ToArray();
    }

    static readonly HashSet<string> ArtHosts = new(StringComparer.OrdinalIgnoreCase)
    {
        "shared.akamai.steamstatic.com", "shared.steamstatic.com", "shared.cloudflare.steamstatic.com",
        "cdn.akamai.steamstatic.com", "cdn.cloudflare.steamstatic.com", "cdn.steamstatic.com",
    };
    internal static bool Still(string? url, int app)
    {
        if (string.IsNullOrWhiteSpace(url) || url.Length > 900 ||
            !Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != "https" || !uri.IsDefaultPort ||
            uri.UserInfo != "" || uri.Query != "" || uri.Fragment != "" || !ArtHosts.Contains(uri.Host)) return false;
        var path = uri.AbsolutePath;
        if (uri.Host.EndsWith(".steamstatic.com"))
            return app > 0 && Regex.IsMatch(path, @"^/(?:store_item_assets/steam|steam)/apps/" + app +
                @"/(?:[A-Za-z0-9_-]{6,96}/)?(?:ss_[a-fA-F0-9]{16,64}|\d{5,16})(?:\.\d+x\d+)?\.jpg$");
        return false;
    }

    static MediaSet Sanitize(MediaSet m)
    {
        int app = m.Steam is > 0 and < 100_000_000 ? m.Steam : 0;
        return m with
        {
            Steam = app,
            Required = m.Required is > 65535 and < 4398046511104 ? m.Required : 0,
            Basis = m.Basis is "epic" or "steam" or "pc" or "publisher" or "estimate" ? m.Basis : "",
            Shots = (m.Shots ?? []).Where(p => Still(p, app)).Distinct().Take(16).ToArray(),
            Films = (m.Films ?? []).Where(f => f != null && Regex.IsMatch(f.Id ?? "", @"\A[\w-]{11}\z", RegexOptions.ECMAScript)
                && !string.IsNullOrEmpty(f.Title) && f.Title.Length <= 240 && f.Seconds >= 300)
                .DistinctBy(f => f.Id).Take(3).ToArray()
        };
    }
    static MediaSet Local(Game game)
    {
        lock (Gate)
        {
            if (Memory.TryGetValue(game.Id, out var known)) return known;
            int app = game.Id.StartsWith('s') && int.TryParse(game.Id.AsSpan(1), out int n) ? n : 0;
            var current = new MediaSet { Steam = app };
            var file = CachePath(game.Id);
            if (StrId(game.Id) != "" && File.Exists(file))
            {
                try
                {
                    var tmp = JsonSerializer.Deserialize<MediaSet>(Bytes(file, 150000), Json);
                    if (tmp != null && (app == 0 || tmp.Steam == app))
                    {
                        var last = Sanitize(tmp);
                        current = current with
                        {
                            Steam = last.Steam,
                            Shots = last.Shots.Length > 0 ? last.Shots : current.Shots,
                            Films = last.Films.Length > 0 ? last.Films : current.Films,
                            Required = current.Required > 0 ? current.Required : last.Required,
                            Basis = current.Required > 0 ? current.Basis : last.Basis,
                            Updated = last.Updated
                        };
                    }
                }
                catch (Exception e) when (e is IOException or InvalidDataException or JsonException or UnauthorizedAccessException) { }
            }
            return Memory[game.Id] = current;
        }
    }

    public static void ApplySize(Game game)
    {
        var m = Local(game);
        game.Required = m.Required; game.Basis = string.IsNullOrEmpty(m.Basis) ? null : m.Basis;
    }
    public static MediaSet Read(Game game)
    {
        var m = Local(game);
        return m with { Films = m.Films.Where(f => Gameplay.Score(game, f.Title, f.Seconds) > 0).ToArray() };
    }
    static void Persist(Game g, MediaSet m)
    {
        if (StrId(g.Id) == "") return;
        lock (Gate)
        {
            Memory[g.Id] = m;
            try { Save(CachePath(g.Id), JsonSerializer.Serialize(m, Json)); }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        }
    }
    internal static int MatchCandidate(string title, JsonElement raw)
    {
        var items = raw.Get("items").Seq().Where(item => item.Str("type") == "app")
            .Select(item => (Id: (int)item.Num("id"), Title: Gameplay.Clean(item.Str("name"))))
            .Where(item => item.Id is > 0 and < 100_000_000).ToList();
        var exact = items.Where(item => Normal(item.Title) == Normal(title)).Select(item => item.Id).Distinct().ToArray();
        if (exact.Length != 0) return exact.Length == 1 ? exact[0] : 0;
        // A single release may have an edition suffix on only one storefront.
        // Do not fall back to the first result or to substring matches.
        var baseName = Normal(Gameplay.BaseName(title));
        if (baseName.Length < 4) return 0;
        var same = items.Where(item => Normal(Gameplay.BaseName(item.Title)) == baseName)
            .Select(item => item.Id).Distinct().ToArray();
        return same.Length == 1 ? same[0] : 0;
    }

    static async Task<int> MatchStore(Game game, CancellationToken ct)
    {
        var term = Gameplay.BaseName(Gameplay.Clean(game.Title));
        if (term.Length < 3) return 0;
        var url = "https://store.steampowered.com/api/storesearch/?l=english&cc=us&term=" + Uri.EscapeDataString(term);
        var raw = JsonSerializer.Deserialize<JsonElement>(await Fetch(url, 300000, ct));
        return MatchCandidate(Gameplay.Clean(game.Title), raw);
    }

    static async Task<MediaSet> Store(Game game, MediaSet old, CancellationToken ct)
    {
        var app = old.Steam > 0 ? old.Steam : await MatchStore(game, ct);
        if (app == 0) return old;
        var url = $"https://store.steampowered.com/api/appdetails?appids={app}&cc=us&l=english";
        var doc = JsonSerializer.Deserialize<JsonElement>(await Fetch(url, 3000000, ct));
        var payload = doc.Get(app.ToString()).Get("data");
        if (payload.Num("steam_appid") != app || payload.Str("type") != "game") return old;
        // The "movies" field contains store marketing material and is never used.
        var shots = payload.Get("screenshots").Seq().Select(f => f.Str("path_full").Split('?')[0])
            .Where(s => Still(s, app)).Distinct().Take(16).ToArray();
        var pc = payload.Get("pc_requirements");
        long bytes = DiskUsage.StorageRequirement(pc.Str("minimum"));
        if (bytes == 0) bytes = DiskUsage.StorageRequirement(pc.Str("recommended"));
        return old with
        {
            Steam = app,
            Shots = shots.Length > 0 ? shots : old.Shots,
            Required = old.Required > 0 ? old.Required : bytes,
            Basis = old.Required > 0 ? old.Basis : game.Id.StartsWith("s") ? "steam" : "pc"
        };
    }
    static async Task<T?> Attempt<T>(Func<Task<T>> request, CancellationToken ct) where T : class
    {
        try { return await request(); }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested) { return null; }
        catch (Exception e) when (e is HttpRequestException or JsonException or InvalidDataException or IOException or
            RegexMatchTimeoutException or InvalidOperationException or ArgumentException)
        { return null; }
    }

    public static async Task Resolve(Game g, bool force, Action<MediaSet, bool> update, CancellationToken token)
    {
        var current = Read(g);
        long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        bool cached = !force && current.Updated > 0 && now >= current.Updated &&
                      now - current.Updated < (current.Films.Length == 0 || current.Shots.Length == 0 ? 900 : 14 * 86400);
        bool needStills = !cached && (force || current.Shots.Length == 0 ||
            current.Required == 0 && g.Size == 0 && g.Estimate == 0 && current.Steam > 0);
        bool needMovie = !cached && (force || current.Films.Length == 0 || current.Updated > 0);
        update(current, needStills || needMovie);
        if (!needStills && !needMovie) return;
        await Task.Delay(210, token);
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token);
        timeout.CancelAfter(TimeSpan.FromSeconds(24));
        var ct = timeout.Token;
        var stills = needStills ? Attempt(() => Store(g, current, ct), ct) : Task.FromResult<MediaSet?>(null);
        var movies = needMovie ? Attempt(() => Gameplay.Discover(g, ct), ct) : Task.FromResult<List<Recording>?>(null);
        try
        {
            await Task.WhenAny(stills, movies);
            token.ThrowIfCancellationRequested();
            if (stills.IsCompletedSuccessfully && stills.Result != null)
            {
                current = stills.Result;
                if (!movies.IsCompleted) update(current, true);
            }
            if (movies.IsCompletedSuccessfully && movies.Result?.Count > 0 && !stills.IsCompleted)
                update(current with { Films = movies.Result.ToArray() }, true);
            await Task.WhenAll(stills, movies);
        }
        catch (OperationCanceledException) when (!token.IsCancellationRequested) { }
        token.ThrowIfCancellationRequested();
        if (stills.IsCompletedSuccessfully && stills.Result != null) current = stills.Result;
        if (movies.IsCompletedSuccessfully && movies.Result?.Count > 0) current = current with { Films = movies.Result.ToArray() };
        current = Sanitize(current with { Updated = now });
        Persist(g, current);
        update(current, false);
    }
}
