using System.IO.Compression;
using System.Text.Json;
using static PlayShelf.IO;

namespace PlayShelf;

// Only the trimmed fields needed for local lookups are retained after an import.
internal sealed record Duration(int Id, int Year, int Main, int Extra, int Complete,
    int MainVotes, int ExtraVotes, int CompleteVotes);

internal sealed record Rating(int Cents, int Votes, int Percent, bool Indie);

internal sealed class Catalog
{
    internal const string Collection = "Steam「小游戏」分类";
    internal const string DurationFile = "通关时长.json.gz";
    internal const string PriceFile = "Steam统计.json.gz";
    readonly Dictionary<string, Duration> times = ReadIndex<string, Duration>(DurationFile);
    readonly Dictionary<int, Rating> prices = ReadIndex<int, Rating>(PriceFile);
    public int TimeCount => times.Count;
    public int PriceCount => prices.Count;

    static Dictionary<K, V> ReadIndex<K, V>(string path) where K : notnull
    {
        if (!File.Exists(Here(path))) return [];
        try
        {
            using var file = File.OpenRead(Here(path));
            using var gz = new GZipStream(file, CompressionMode.Decompress);
            return JsonSerializer.Deserialize<Dictionary<K, V>>(gz, Json) ?? [];
        }
        catch (Exception ex) when (ex is IOException or JsonException or InvalidDataException or UnauthorizedAccessException)
        {
            // An invalid optional index should not prevent offline library access.
            return [];
        }
    }

    internal static void SaveIndex<K, V>(string name, Dictionary<K, V> rows) where K : notnull
    {
        var target = Here(name);
        var temp = target + ".partial";
        Directory.CreateDirectory(Root);
        try
        {
            using (var f = File.Create(temp))
            using (var gz = new GZipStream(f, CompressionLevel.Fastest))
                JsonSerializer.Serialize(gz, rows, Json);
            File.Move(temp, target, true);
        }
        finally
        {
            if (File.Exists(temp)) File.Delete(temp);
        }
    }

    public void Refresh(Game g)
    {
        if (g.Filter != Collection) g.Filter = null;
        string key = Normal(g.Title);
        times.TryGetValue(key, out var t);
        if (t == null && !string.IsNullOrEmpty(g.Local))
            times.TryGetValue(Normal(g.Local), out t);

        Rating? stats = null;
        if (g.Id.StartsWith('s') && int.TryParse(g.Id.AsSpan(1), out int app))
            prices.TryGetValue(app, out stats);

        bool sessionGame = t?.Main is not > 0 && !g.Features.Contains("单人") &&
            g.Features.Any(tag => tag is "多人" or "在线多人" or "本地多人" or "竞技");
        g.Meta = JsonSerializer.SerializeToElement(new
        {
            hid = t?.Id ?? 0,
            year = g.Release > 0 ? g.Release : t?.Year ?? 0,
            m = t?.Main ?? 0,
            x = t?.Extra ?? 0,
            c = t?.Complete ?? 0,
            mc = t?.MainVotes ?? 0,
            xc = t?.ExtraVotes ?? 0,
            cc = t?.CompleteVotes ?? 0,
            open = sessionGame && t == null,
            vp = stats is { Votes: >= 10 } ? stats.Percent : 0,
            vs = stats is { Votes: >= 10 } ? stats.Votes : 0
        }, Json);

        if (g.Filter != null || g.Star || g.Seconds > 0 || g.Last > 0 || g.Installed || stats == null)
            return;
        bool cheap = stats.Cents is > 0 and <= 510 && stats.Votes < 5000 &&
            (stats.Indie || stats.Votes < 500);
        bool niche = stats.Cents == 0 && stats.Votes is >= 8 and <= 200;
        int historical = stats.Votes >= 8 ? stats.Percent : -1;
        bool weak = g.Score is > 0 and < 70 || historical is >= 0 and < 70;
        if ((!cheap && !niche) || !weak || g.Score >= 80 || historical >= 80) return;
        string reason = historical is >= 0 and < 70
            ? $"历史好评 {historical}%（{stats.Votes:N0} 条）"
            : $"Steam 好评 {g.Score}%";
        g.Filter = (cheap ? "低价小体量游戏" : "免费或未标价的小众游戏") + " · " + reason;
    }
}
