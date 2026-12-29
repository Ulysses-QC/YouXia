using System.Text;
using System.Text.Json;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using static PlayShelf.IO;
namespace PlayShelf;

internal static class EpicReader
{
    static readonly Dictionary<string, string> Terms = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Action"] = "动作",
        ["Adventure"] = "冒险",
        ["RPG"] = "角色扮演",
        ["Indie"] = "独立",
        ["Shooter"] = "射击",
        ["Racing"] = "竞速",
        ["Simulation"] = "模拟",
        ["Puzzle"] = "解谜",
        ["Survival"] = "生存",
        ["Casual"] = "休闲",
        ["Horror"] = "恐怖",
        ["Rogue-Lite"] = "肉鸽",
        ["Stealth"] = "潜行",
        ["City Builder"] = "城市建造",
        ["Strategy"] = "策略",
        ["Action-Adventure"] = "动作",
        ["Open World"] = "开放世界",
        ["Dungeon Crawler"] = "地牢探险",
        ["Fighting"] = "格斗",
        ["First Person"] = "第一人称",
        ["Platformer"] = "平台跳跃",
        ["Exploration"] = "探索",
        ["Turn-Based"] = "回合制",
        ["Turn-Based Strategy"] = "回合制",
        ["RTS"] = "即时战略",
        ["Narration"] = "叙事",
        ["Card Game"] = "卡牌",
        ["Space"] = "太空",
        ["Fantasy"] = "奇幻",
        ["Sports"] = "体育",
        ["Tower Defense"] = "塔防",
        ["Comedy"] = "喜剧",
        ["Music"] = "音乐",
        ["Party"] = "派对",
        ["Trivia"] = "问答",
        ["Retro"] = "复古",
        ["Single Player"] = "单人",
        ["Online Multiplayer"] = "在线多人",
        ["Multiplayer"] = "多人",
        ["Local Multiplayer"] = "本地多人",
        ["Controller Support"] = "支持手柄",
        ["Co-op"] = "合作",
        ["Cross Platform"] = "跨平台",
        ["Competitive"] = "竞技"
    };
    static string ImageKey(JsonElement k) =>
        Convert.ToHexStringLower(SHA1.HashData(Encoding.UTF8.GetBytes(k.Str("url"))));
    static string? GetImage(string dir, IEnumerable<JsonElement> images, bool wide)
    {
        var keys = images.Where(k => k.Str("url").Length > 0).OrderByDescending(k => k.Str("type") == (wide ? "DieselGameBox" : "DieselGameBoxTall") ? 10 : wide ? (k.Num("width") > k.Num("height") ? 2 : 0) : (k.Num("height") > k.Num("width") ? 2 : 0));
        foreach (var k in keys)
        {
            var md = k.Str("md5"); var key = wide || !Regex.IsMatch(md, @"^[a-fA-F0-9]{32}$") ? ImageKey(k) : md;
            var file = Path.Combine(dir, key + ".jpg");
            if (File.Exists(file)) return file;
        }
        return null;
    }
    static HashSet<string> Installed(string root)
    {
        var file = Path.Combine(root, "installations.jsonl"); var ret = new HashSet<string>();
        if (!File.Exists(file)) return ret;
        foreach (var line in Text(file).Split('\n', StringSplitOptions.RemoveEmptyEntries))
        {
            try
            {
                var j = JsonSerializer.Deserialize<JsonElement>(line); var name = j.Str("artifactId");
                if (string.IsNullOrEmpty(name)) continue;
                var dir = j.Str("dir");
                if (!j.Yes("complete") || dir.Length < 3 || !Path.IsPathFullyQualified(dir) || dir.StartsWith(@"\\") || !Directory.Exists(dir)) ret.Remove(name); else ret.Add(name);
            }
            catch (JsonException) { }
        }
        return ret;
    }
    public static List<Game> Read(SourcePaths paths, Library lib)
    {
        var root = paths.Epic; var user = paths.EpicUser;
        if (user == "") throw new DirectoryNotFoundException("没有 Epic 缓存");
        var inventory = J(Path.Combine(user, "library-cache.json"));
        var catalogItems = J(Path.Combine(root, @"cache\prod\catalog-cache.json")).Get("items");
        if (catalogItems.ValueKind != JsonValueKind.Object) throw new InvalidDataException("Epic 目录不完整");
        var played = J(Path.Combine(user, "playtime-cache.json"), true).Get("items");
        var time = played.Seq().GroupBy(t => t.Str("artifactId")).ToDictionary(g => g.Key, g => Math.Max(0, g.Max(x => x.Num("totalTime"))));
        lib.NoEpicTimes = played.ValueKind != JsonValueKind.Array;
        var avail = J(Path.Combine(user, "platform-availability-cache.json"), true).Get("statuses");
        var fav = J(Path.Combine(user, "collection-items-EGS_STATIC_FAV_COLLECTION.json"), true).Get("items").Seq().Select(i => i.Str("catalogId")).ToHashSet();
        var last = J(Path.Combine(root, "last-played.json"), true).Get(Path.GetFileName(user));
        var installed = Installed(root);
        var sizes = DiskUsage.Epic(root);
        var images = Path.Combine(root, "images"); var wide = Path.Combine(images, "heroes");
        var items = new Dictionary<string, Game>();
        lib.EpicStamp = Math.Max(Stamp(Path.Combine(user, "library-cache.json")), Stamp(Path.Combine(user, "playtime-cache.json")));
        foreach (var i in inventory.Get("items").Seq())
        {
            if (!i.Yes("owned") || i.Str("recordType") != "APPLICATION") continue;
            lib.EpicOwned++;
            var app = i.Get("appId"); var name = StrId(app.Str("appName")); var itemId = app.Str("itemId"); var key = i.Str("relationshipId");
            if (name == "") continue;
            var info = catalogItems.Get(itemId).Get("item");
            var categories = info.Get("categories").Seq().Select(c => c.Str("path")).ToHashSet();
            var title = Short(i.Str("title").Trim());
            if (title == "" || info.Get("mainGameItem").ValueKind == JsonValueKind.Object || categories.Overlaps(["software", "addons", "engines", "digitalextras", "mods", "plugins", "editors"]) || Aux(title)) continue;
            var tags = new List<string>(); var features = new List<string>();
            foreach (var tag in i.Get("tags").Seq())
            {
                var text = tag.Str("name"); text = Terms.GetValueOrDefault(text, text);
                if (tag.Str("groupName") == "genre") tags.Add(text); else if (tag.Str("groupName") == "feature") features.Add(text);
            }
            var art = info.Get("keyImages").Seq().ToArray();
            var g = new Game
            {
                Id = "e" + name,
                Title = title,
                Tags = tags.Distinct().ToArray(),
                Features = features.Distinct().ToArray(),
                Dev = Short(info.Str("developer")),
                Seconds = time.GetValueOrDefault(name),
                Added = DateTimeVal(i.Str("acquisitionDate")),
                Last = DateTimeVal(last.Str(key)),
                Star = fav.Contains(itemId),
                Installed = installed.Contains(name),
                Size = sizes.GetValueOrDefault(name),
                Incompatible = avail.Get(key).Str("status") == "incompatible",
                PosterFile = GetImage(images, art, false),
                HeroFile = GetImage(wide, art, true)
            };
            items[g.Id] = g;
        }
        // Some Epic entries are optional multiplayer clients of a separate base game.
        // Keep the entry if it is the only edition or has its own progress.
        const string suffix = " Multiplayer";
        var titles = items.Values.Select(g => g.Title).ToHashSet(StringComparer.OrdinalIgnoreCase);
        return items.Values.Where(g => g.Seconds > 0 || g.Installed || g.Star ||
            !g.Title.EndsWith(suffix, StringComparison.OrdinalIgnoreCase) ||
            !titles.Contains(g.Title[..^suffix.Length])).ToList();
    }
    public static string LaunchId(SourcePaths paths, string id)
    {
        var u = paths.EpicUser;
        if (u != "" && Installed(paths.Epic).Contains(id))
        {
            var i = J(Path.Combine(u, "library-cache.json")).Get("items").Seq().FirstOrDefault(t => t.Yes("owned") && t.Get("appId").Str("appName") == id);
            string key = i.Str("relationshipId");
            if (Regex.IsMatch(key, @"^[\w.-]{1,96}:[\w.-]{1,96}:[a-zA-Z0-9_\-]{1,112}$")) return Uri.EscapeDataString(key);
        }
        return "";
    }
}
