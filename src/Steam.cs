using System.Text.Json;
using System.Text.RegularExpressions;
using static PlayShelf.IO;
namespace PlayShelf;

internal static class SteamReader
{
    static readonly Dictionary<int, string> Kind = new()
    {
        [1] = "动作",
        [2] = "策略",
        [3] = "角色扮演",
        [4] = "休闲",
        [9] = "竞速",
        [18] = "体育",
        [23] = "独立",
        [25] = "冒险",
        [28] = "模拟",
        [29] = "大型多人",
        [37] = "免费",
        [70] = "抢先体验"
    };
    static readonly Dictionary<int, string> Tag = new()
    {
        [19] = "动作",
        [21] = "冒险",
        [122] = "角色扮演",
        [9] = "策略",
        [599] = "模拟",
        [492] = "独立",
        [597] = "休闲",
        [699] = "竞速",
        [701] = "体育",
        [4182] = "单人",
        [3859] = "多人",
        [1774] = "射击",
        [1663] = "第一人称射击",
        [1662] = "生存",
        [4026] = "高难度",
        [1695] = "开放世界",
        [1625] = "平台跳跃",
        [1664] = "解谜",
        [29482] = "类魂",
        [1684] = "奇幻",
        [1742] = "剧情丰富",
        [1667] = "恐怖",
        [1687] = "潜行",
        [4004] = "复古",
        [3839] = "第一人称",
        [4231] = "角色扮演",
        [3878] = "竞技",
        [1770] = "桌游",
        [1716] = "肉鸽",
        [1718] = "MOBA",
        [1693] = "经典",
        [3834] = "探索",
        [1685] = "合作",
        [3942] = "科幻",
        [3987] = "历史",
        [3978] = "生存恐怖",
        [1775] = "玩家对战",
        [1697] = "第三人称",
        [1773] = "街机",
        [1643] = "建造",
        [1677] = "回合制",
        [1676] = "即时战略",
        [7332] = "基地建设",
        [4604] = "黑暗奇幻",
        [4106] = "动作",
        [1645] = "塔防",
        [1646] = "砍杀",
        [1654] = "治愈",
        [552282] = "治愈",
        [97376] = "治愈",
        [1721] = "心理恐怖",
        [1719] = "喜剧",
        [3959] = "肉鸽",
        [42804] = "肉鸽",
        [3843] = "合作",
        [3841] = "合作",
        [4325] = "回合制",
        [1741] = "回合制",
        [14139] = "回合制",
        [1755] = "太空",
        [3799] = "视觉小说",
        [11014] = "互动小说",
        [10235] = "生活模拟",
        [1666] = "卡牌",
        [32322] = "卡牌",
        [791774] = "卡牌",
        [5900] = "步行模拟",
        [1659] = "丧尸",
        [3810] = "沙盒",
        [5613] = "推理",
        [1708] = "战术",
        [3814] = "第三人称射击",
        [4328] = "城市建造",
        [7702] = "叙事",
        [4036] = "跑酷",
        [4736] = "格斗",
        [4608] = "剑术",
        [1621] = "音乐",
        [15045] = "飞行"
    };
    static (HashSet<int>, HashSet<int>) Collections(string user)
    {
        var small = new HashSet<int>(); var fav = new HashSet<int>();
        var j = J(Path.Combine(user, @"config\cloudstorage\cloud-storage-namespace-1.json"), true);
        foreach (var pair in j.Seq())
        {
            if (pair.ValueKind != JsonValueKind.Array || pair.GetArrayLength() < 2) continue;
            var name = pair[0].ToString();
            if (!name.StartsWith("user-collections.")) continue;
            try
            {
                var x = JsonSerializer.Deserialize<JsonElement>(pair[1].Str("value"));
                var target = x.Str("name") == "小游戏" || name.EndsWith("-小游戏") ? small : name == "user-collections.favorite" ? fav : null;
                if (target == null) continue;
                foreach (var v in x.Get("added").Seq()) if (v.TryGetInt32(out int id)) target.Add(id);
                foreach (var v in x.Get("removed").Seq()) if (v.TryGetInt32(out int id)) target.Remove(id);
            }
            catch (JsonException) { }
        }
        return (small, fav);
    }
    internal static IEnumerable<string> Libraries(string steam)
    {
        string apps = Path.Combine(steam, "steamapps"); var folders = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { apps };
        var lib = Path.Combine(apps, "libraryfolders.vdf");
        if (File.Exists(lib)) foreach (var f in KV.FromText(Text(lib)).Sub("libraryfolders").Values.OfType<KV>())
        {
            var path = f.S("path");
            if (!Regex.IsMatch(path, @"^[A-Za-z]:[\\/]")) continue;
            folders.Add(Path.Combine(path, "steamapps"));
        }
        return folders;
    }
    static Dictionary<int, KV> Installed(string steam)
    {
        var installed = new Dictionary<int, KV>();
        foreach (var dir in Libraries(steam))
        {
            if (!Directory.Exists(dir)) continue;
            foreach (var file in Directory.EnumerateFiles(dir, "appmanifest_*.acf"))
            {
                try
                {
                    var a = KV.FromText(Text(file)).Sub("AppState"); var loc = a.S("installdir");
                    if ((a.N("StateFlags") & 4) == 0 || loc.Length < 1 || loc.ContainsAnySlash()) continue;
                    if (Directory.Exists(Path.Combine(dir, "common", loc))) installed[(int)a.N("appid")] = a;
                }
                catch (IOException) { }
            }
        }
        return installed;
    }
    static bool ContainsAnySlash(this string s) => s.Contains('/') || s.Contains('\\') || s.Contains(':') || s == "..";
    static (string?, string?) Artwork(string root, int id)
    {
        string folder = Path.Combine(root, "librarycache", id.ToString());
        if (!Directory.Exists(folder)) return (null, null);
        var files = Directory.EnumerateFiles(folder, "*", new EnumerationOptions { RecurseSubdirectories = true, MaxRecursionDepth = 1, AttributesToSkip = FileAttributes.ReparsePoint, IgnoreInaccessible = true })
         .Where(file => Regex.IsMatch(Path.GetFileName(file), @"^library_.+\.(?:jpg|png|webp|jpeg)$", RegexOptions.IgnoreCase)).Select(f => new FileInfo(f)).ToArray();
        string? Find(string pattern) => files.Where(f => Regex.IsMatch(f.Name, pattern, RegexOptions.IgnoreCase))
            .OrderByDescending(f => f.Name.Contains("schinese") ? 3 : f.Name.Contains("english") ? 2 : 1)
            .ThenByDescending(f => f.LastWriteTimeUtc).ThenByDescending(f => f.Length).FirstOrDefault()?.FullName;
        string? header = Find("^library_header");
        return (Find(@"^library_(?:600x900|capsule)(?:_|\.)") ?? header, Find(@"^library_hero(?!_blur)") ?? header);
    }
    static int Year(long t) => t > 1000000 && t < 4102444800 ? DateTimeOffset.FromUnixTimeSeconds(t).Year : 0;
    public static List<Game> Read(SourcePaths paths, Library lib)
    {
        var root = paths.Steam; var user = paths.SteamUser;
        if (user == "" || root == "") throw new DirectoryNotFoundException("没有 Steam 用户缓存");
        var cache = Path.Combine(root, "appcache");
        var packageFile = Path.Combine(cache, "packageinfo.vdf");
        var packages = new KvReader(Bytes(packageFile));
        var ids = packages.AppsInPackages();
        var acfs = Installed(root); ids.UnionWith(acfs.Keys);
        var (small, fav) = Collections(user);
        var config = Path.Combine(user, @"config\localconfig.vdf");
        KV local = KV.FromText(Text(config)).Sub("UserLocalConfigStore").Sub("Software").Sub("Valve").Sub("Steam").Sub("apps");
        lib.NoSteamTimes = local.Count == 0;
        lib.SteamStamp = Math.Max(Stamp(config), Stamp(packageFile));
        var entries = new Dictionary<int, Game>();
        var info = Path.Combine(cache, "appinfo");
        var files = Directory.Exists(info) ? Directory.GetFiles(info, "appinfo_??.vdf") : [];
        if (files.Length == 0) files = [Path.Combine(cache, "appinfo.vdf")];
        int unreadable = 0;
        foreach (string file in files)
        {
            try
            {
                var reader = new KvReader(Bytes(file, 256 * 1024 * 1024));
                foreach (var (id, app) in reader.AppInfos(ids))
                {
                    var c = app.Sub("common"); var ext = app.Sub("extended");
                    if (!c.S("type").Equals("game", StringComparison.OrdinalIgnoreCase)) continue;
                    string name = Short(c.S("name").Trim()); if (string.IsNullOrEmpty(name)) continue;
                    lib.SteamCandidates++;
                    if (Aux(name)) continue;
                    var tr = c.Sub("name_localized"); var cfg = local.Sub(id.ToString()); var acf = acfs.GetValueOrDefault(id) ?? KV.Empty;
                    var tags = c.Sub("store_tags").Values.Select(o => Tag.GetValueOrDefault(Convert.ToInt32(o)))
                        .Concat(c.Sub("genres").Values.Select(o => Kind.GetValueOrDefault(Convert.ToInt32(o))))
                        .OfType<string>().Where(x => x != "单人" && x != "多人").Distinct().ToArray();
                    List<string> feat = []; var cats = c.Sub("category");
                    bool C(int n) => cats.N("category_" + n) > 0;
                    if (C(2)) feat.Add("单人"); if (C(1)) feat.Add("多人"); if (C(9) || C(38) || C(39)) feat.Add("合作");
                    if (C(24) || C(39)) feat.Add("本地多人"); if (C(36) || C(38)) feat.Add("在线多人");
                    if (C(18) || C(28) || c.S("controller_support") is "full" or "partial") feat.Add("支持手柄");
                    if (c.Sub("supported_languages").Sub("schinese").N("supported") == 1 || c.Sub("languages").N("schinese") == 1) feat.Add("简体中文");
                    if (c.Sub("supported_languages").Sub("schinese").N("full_audio") == 1) feat.Add("中文配音");
                    var (poster, hero) = Artwork(cache, id);
                    var g = new Game
                    {
                        Id = "s" + id,
                        Title = name,
                        Local = Short(tr.S("schinese").Length > 0 ? tr.S("schinese") : tr.S("sc_schinese")),
                        Tags = tags,
                        Features = feat.ToArray(),
                        Dev = Short(ext.S("developer")),
                        Score = (int)c.N("review_percentage"),
                        Release = Year(c.N("steam_release_date")),
                        Seconds = Math.Max(cfg.N("Playtime"), 0) * 60,
                        Last = cfg.N("LastPlayed"),
                        Recent = Math.Max(0, cfg.N("Playtime2wks")) * 60,
                        Installed = acfs.ContainsKey(id),
                        Size = acf.N("SizeOnDisk"),
                        Estimate = DiskUsage.Steam(app.Sub("depots"), packages.Depots.GetValueOrDefault(id)),
                        Star = fav.Contains(id),
                        PosterFile = poster,
                        HeroFile = hero,
                        Incompatible = c.S("ReleaseState") == "prerelease" && !acfs.ContainsKey(id)
                    };
                    if (small.Contains(id)) g.Filter = Catalog.Collection;
                    entries[id] = g;
                }
            }
            catch (Exception ex) when (ex is IOException or InvalidDataException or IndexOutOfRangeException or ArgumentException) { unreadable++; }
        }
        if (unreadable > 0) throw new InvalidDataException($"Steam 有 {unreadable} 份游戏缓存暂不可读");
        return entries.Values.OrderBy(g => g.Id).ToList();
    }
}
