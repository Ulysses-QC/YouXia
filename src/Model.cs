using System.Reflection;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using Microsoft.Win32;
using static PlayShelf.IO;
namespace PlayShelf;

internal static class IO
{
    internal static readonly string Root = Path.Combine(AppContext.BaseDirectory, "游匣数据");
    internal static string Here(string child) => Path.Combine(Root, child);
    internal static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingDefault,
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        MaxDepth = 64
    };
    internal static Stream Resource(string name) => Assembly.GetExecutingAssembly().GetManifestResourceStream(name) ?? throw new FileNotFoundException(name);
    internal static byte[] Bytes(string path, long limit = 32 * 1024 * 1024)
    {
        using var f = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
        if (f.Length > limit) throw new InvalidDataException("文件过大");
        var b = new byte[checked((int)f.Length)]; f.ReadExactly(b);
        return b;
    }
    internal static string Text(string path) => Encoding.UTF8.GetString(Bytes(path)).TrimStart('\uFEFF');
    internal static JsonElement J(string file, bool optional = false)
    {
        try { return JsonSerializer.Deserialize<JsonElement>(Text(file)); }
        catch (Exception) when (optional) { return default; }
    }
    internal static JsonElement Get(this JsonElement e, string key) => e.ValueKind == JsonValueKind.Object && e.TryGetProperty(key, out var v) ? v : default;
    internal static string Str(this JsonElement e, string key) => e.Get(key).ToString();
    internal static long Num(this JsonElement e, string key) => long.TryParse(e.Str(key), out var l) ? l : 0;
    internal static bool Yes(this JsonElement e, string key) => e.Get(key).ValueKind == JsonValueKind.True;
    internal static IEnumerable<JsonElement> Seq(this JsonElement e) => e.ValueKind == JsonValueKind.Array ? e.EnumerateArray() : Enumerable.Empty<JsonElement>();
    internal static long DateTimeVal(string? str) => DateTimeOffset.TryParse(str, out var v) ? v.ToUnixTimeSeconds() : 0;
    internal static long Stamp(string file) => File.Exists(file) ? new DateTimeOffset(File.GetLastWriteTimeUtc(file)).ToUnixTimeSeconds() : 0;
    internal static void Save(string path, string text)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var tmp = path + ".partial";
        File.WriteAllText(tmp, text, new UTF8Encoding(false));
        File.Move(tmp, path, true);
    }
    internal static string StrId(string s) => Regex.IsMatch(s, @"^[a-zA-Z0-9_\-]{1,112}$") ? s : "";
    internal static string Short(string s, int max = 180) => s.Length > max ? s[..max] : s;
    internal static string Normal(string name) => string.Concat(name.Replace("™", "").Replace("®", "").ToLowerInvariant().Normalize(NormalizationForm.FormKD).Where(char.IsLetterOrDigit));
    internal static bool Aux(string title) => Regex.IsMatch(title, @"\b(?:beta|demo|playtest|test ?server|test branch|experimental server|public test)\b|\dBeta$|试玩|测试版|pre-game editor|resource archiver|soundtrack|public testing|legacy mode|^Dedicated Server| - (?:Benchmark|Mod Kit|Level Editor|Public Beta)$", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    internal static string ResolveSteam()
    {
        string? s = null;
        try { s = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath", null) as string; }
        catch (Exception ex) when (ex is System.Security.SecurityException or UnauthorizedAccessException or IOException) { }
        return new[] { s, @"C:\Program Files (x86)\Steam", Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Steam") }.FirstOrDefault(x => !string.IsNullOrWhiteSpace(x) && Directory.Exists(Path.Combine(x, "appcache"))) ?? "";
    }
    internal static string ResolveEpic()
    {
        string sub = "com.epicgames.eglv2";
        return new[] { Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "AppData", "Local", sub), Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), sub) }.FirstOrDefault(x => Directory.Exists(Path.Combine(x, "cache", "prod", "account"))) ?? "";
    }
    internal static string Recent(string dir, string child)
    {
        if (!Directory.Exists(dir)) return "";
        return Directory.EnumerateDirectories(dir).Where(f => !File.GetAttributes(f).HasFlag(FileAttributes.ReparsePoint) && File.Exists(Path.Combine(f, child))).OrderByDescending(f => File.GetLastWriteTimeUtc(Path.Combine(f, child))).FirstOrDefault() ?? "";
    }
}
internal sealed class Game
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Local { get; set; }
    public string[] Tags { get; set; } = [];
    public string[] Features { get; set; } = [];
    public string? Dev { get; set; }
    public int Release { get; set; }
    public long Seconds { get; set; }
    public long Last { get; set; }
    public long Recent { get; set; }
    public long Added { get; set; }
    public long Size { get; set; }
    public long Estimate { get; set; }
    public long Required { get; set; }
    public string? Basis { get; set; }
    public bool Installed { get; set; }
    public bool Star { get; set; }
    public int Score { get; set; }
    public string? Filter { get; set; }
    public bool Incompatible { get; set; }
    public string? Cover { get; set; }
    public string? Hero { get; set; }
    public JsonElement Meta { get; set; }
    [JsonIgnore] public string? PosterFile, HeroFile;
}
internal sealed class Library
{
    public List<Game> Rows { get; set; } = [];
    public long Scanned { get; set; }
    public long SteamStamp { get; set; }
    public long EpicStamp { get; set; }
    public int EpicOwned { get; set; }
    public int SteamCandidates { get; set; }
    public string? SteamNotice { get; set; }
    public string? EpicNotice { get; set; }
    public bool NoEpicTimes { get; set; }
    public bool NoSteamTimes { get; set; }
    public int TimeEntries { get; set; }
    public int PriceEntries { get; set; }
    public int Version { get; set; } = 2;
}
internal sealed class SourcePaths
{
    public readonly string Steam, Epic;
    internal SourcePaths(string? steam = null, string? epic = null) { Steam = steam ?? ResolveSteam(); Epic = epic ?? ResolveEpic(); }
    public string SteamUser => Steam.Length == 0 ? "" : IO.Recent(Path.Combine(Steam, "userdata"), @"config\localconfig.vdf");
    public string EpicUser => Epic.Length == 0 ? "" : IO.Recent(Path.Combine(Epic, @"cache\prod\account"), "library-cache.json");
    public long Signature()
    {
        var h = new HashCode();
        void Add(string folder, string child)
        {
            if (folder.Length == 0) return;
            var f = Path.Combine(folder, child);
            h.Add(File.GetLastWriteTimeUtc(f).Ticks);
        }
        var su = SteamUser; var eu = EpicUser;
        h.Add(su); h.Add(eu);
        Add(Steam, @"appcache\packageinfo.vdf"); Add(Steam, @"steamapps\libraryfolders.vdf");
        Add(su, @"config\localconfig.vdf"); Add(su, @"config\cloudstorage\cloud-storage-namespace-1.json");
        Add(eu, "library-cache.json"); Add(eu, "playtime-cache.json"); Add(Epic, "installations.jsonl");
        Add(Epic, @"cache\prod\catalog-cache.json"); Add(Epic, "last-played.json"); Add(eu, "collection-items-EGS_STATIC_FAV_COLLECTION.json"); Add(eu, "platform-availability-cache.json");
        if (Steam != "") try { foreach (var dir in SteamReader.Libraries(Steam)) h.Add(Directory.GetLastWriteTimeUtc(dir).Ticks); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        return h.ToHashCode();
    }
}
internal sealed class Scanner
{
    public readonly Catalog Catalog = new();
    public SourcePaths Paths = new();
    public string? Error;
    public static Library LoadLast()
    {
        try { return JsonSerializer.Deserialize<Library>(Text(Here("馆藏.json")), Json) ?? new(); }
        catch { return new(); }
    }
    public Library Scan(Library prev, SourcePaths? paths = null)
    {
        Directory.CreateDirectory(Root);
        Error = null;
        Paths = paths ?? new();
        var now = new Library { Scanned = DateTimeOffset.UtcNow.ToUnixTimeSeconds() };
        foreach (char p in "es")
        {
            List<Game> old = prev.Rows.Where(g => g.Id.StartsWith(p)).ToList();
            try
            {
                var list = p == 'e' ? EpicReader.Read(Paths, now) : SteamReader.Read(Paths, now);
                if (list.Count < 1 || list.Count < old.Count * 0.6) throw new InvalidDataException("缓存缺少数据");
                now.Rows.AddRange(list);
            }
            catch (Exception ex)
            {
                Error += $"{p} {ex.GetType().Name} {ex.Message}\n";
                string why = (old.Count > 0 ? "缓存缺失或格式变化，沿用上次记录" : "没有可读的本地记录，请先在客户端打开一次游戏库");
                if (p == 'e') { now.EpicNotice = why; now.EpicStamp = prev.EpicStamp; now.EpicOwned = prev.EpicOwned; now.NoEpicTimes = prev.NoEpicTimes; }
                else { now.SteamNotice = why; now.SteamStamp = prev.SteamStamp; now.SteamCandidates = prev.SteamCandidates; now.NoSteamTimes = prev.NoSteamTimes; }
                now.Rows.AddRange(old);
            }
        }
        var past = prev.Rows.ToDictionary(g => g.Id, StringComparer.Ordinal);
        foreach (var g in now.Rows)
        {
            if (!past.TryGetValue(g.Id, out var a)) continue;
            if ((g.Id[0] == 'e' ? now.NoEpicTimes : now.NoSteamTimes) && a.Seconds > 0) g.Seconds = a.Seconds;
            if (g.Last == 0 && a.Last > 0 && g.Seconds == a.Seconds) g.Last = a.Last;
            if (g.Added == 0) g.Added = a.Added;
            if (g.PosterFile is null) g.Cover ??= a.Cover;
            if (g.HeroFile is null) g.Hero ??= a.Hero;
        }
        now.TimeEntries = Catalog.TimeCount;
        now.PriceEntries = Catalog.PriceCount;
        // Reference data also applies to retained snapshots when a launcher is offline.
        foreach (var game in now.Rows) Catalog.Refresh(game);
        foreach (var row in now.Rows)
        {
            if (row.Size == 0 && row.Installed && past.TryGetValue(row.Id, out var old) && old.Installed && old.Size > 0)
                row.Estimate = old.Size;
            GameMedia.ApplySize(row);
        }
        Art.Prepare(now);
        Save(Here("馆藏.json"), JsonSerializer.Serialize(now, Json));
        return now;
    }
}
