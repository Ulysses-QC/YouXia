using PlayShelf;
using System.Text;
using static PlayShelf.IO;

static void Check(bool ok, string label)
{
    if (!ok) throw new InvalidOperationException(label);
    Console.WriteLine("PASS  " + label);
}

static string Import(string csv)
{
    using var stream = new MemoryStream(Encoding.UTF8.GetBytes(csv));
    return ReferenceImport.ReadCsv(stream, CancellationToken.None);
}

// Output goes only to the test runner's own bin directory. Tests never call the
// launcher resolver with a real path, or start Steam, Epic or a game.
if (args.Length == 1 && args[0] == "--check-download")
{
    Console.WriteLine(await ReferenceImport.FetchTimes(CancellationToken.None));
    return;
}
if (args.Length == 2 && args[0] == "--check-file")
{
    Console.WriteLine(ReferenceImport.FromFile(args[1], CancellationToken.None));
    return;
}

Check(Aux("Project 8Beta") && Aux("Example: Test Server") &&
      Aux("Example (Test branch)") && !Aux("Test the Waters"), "Auxiliary clients");
var vdf = KV.FromText("\"Root\" { // comment\n \"Title\" \"winter\" \"child\" { \"number\" \"17\" } }");
Check(vdf.Sub("root").Sub("child").N("number") == 17, "Text VDF nesting");
Check(Normal("ORBIT™ – Ⅲ") == Normal("Orbit III"), "Title normalization");

const string header = "id,name,type,platform,main_story,main_story_polled,main_plus_sides,completionist\n";
Import(header + "9,\"Lumen, Bay\",game,\"PC, Switch\",1.5,200,2.1,3\n" +
       "10,Echo,game,PC,2.5,33,5,7\n11,Echo,game,PC,10,30,16,25\n12,Console,game,Switch,3,3,5,6\n");
Check(new Catalog().TimeCount == 1, "Quoted CSV and ambiguous editions");
try { Import("wrong,columns\nthis,should fail\n"); throw new Exception("Invalid import accepted"); }
catch (InvalidDataException) { Check(new Catalog().TimeCount == 1, "Bad import preserves prior index"); }

Import("AppID,Price,DiscountDLC count,Positive,Negative,Genres\n" +
       "100,2,50,0,40,60,Indie\n101,1,0,0,99,1,Indie\n102,2,90,0,30,70,Casual\n");
var catalog = new Catalog();
var game = new Game { Id = "s100", Title = "Lumen, Bay" };
catalog.Refresh(game);
Check(game.Meta.Num("m") == 90 && game.Meta.Num("x") == 126 && game.Meta.Get("c").ValueKind == System.Text.Json.JsonValueKind.Undefined &&
      game.Meta.Get("cc").ValueKind == System.Text.Json.JsonValueKind.Undefined,
    "Only main story and main + sides in minutes");
Check(game.Filter != null, "Low price and weak ratings");
game.Seconds = 90;
catalog.Refresh(game);
Check(game.Filter == null, "Played titles are protected");
game.Seconds = 0; game.Star = true;
catalog.Refresh(game);
Check(game.Filter == null, "Favorites are protected");
game.Star = false; game.Id = "s101";
catalog.Refresh(game);
Check(game.Filter == null, "Acclaimed inexpensive games are protected");
game.Id = "s102";
catalog.Refresh(game);
Check(game.Filter == null, "Discounts do not hide regularly expensive games");
game.Filter = Catalog.Collection;
catalog.Refresh(game);
Check(game.Filter == Catalog.Collection, "Manual collection takes precedence");
game.Id = "eDemo"; game.Filter = null;
catalog.Refresh(game);
Check(game.Filter == null, "Steam rule does not apply to Epic");

var stale = new Library { Rows = [game] };
var fallback = new Scanner().Scan(stale, new SourcePaths("", ""));
Check(fallback.Rows.Count == 1 && fallback.SteamNotice != null && fallback.EpicNotice != null,
    "Missing clients retain previous snapshot");
Check(Scanner.LoadLast().Rows.Single().Title == "Lumen, Bay", "Saved snapshot reloads locally");

// Exercise a live viewer during a swap, including adding and removing a poster.
var fake = Path.Combine(AppContext.BaseDirectory, "fixture.jpg");
File.WriteAllBytes(fake, new byte[512]);
game.PosterFile = fake;
Art.Prepare(fallback);
using var first = Art.Read(game.Cover!);
Check(first?.Length == 512, "Cached cover is readable");
File.WriteAllBytes(fake, new byte[768]);
var other = new Game { Id = "s20", Title = "Second", PosterFile = fake };
fallback.Rows.Add(other);
Art.Prepare(fallback);
using var second = Art.Read(other.Cover!);
Check(second?.Length == 768 && first?.Length == 512, "Replace archive while original response remains open");
fallback.Rows.Remove(other);
Art.Prepare(fallback);
Check(Art.Read(other.Cover!) == null && Art.Read(game.Cover!)?.Length == 768, "Removed covers disappear");
Art.Release();

// Minimum free space, installed file bytes and download volume are different quantities.
const long MB = 1024 * 1024, GB = 1024 * MB;
Check(DiskUsage.StorageRequirement("<li>Memory: 16 GB</li><li><strong>Storage:</strong> 7.5 GB available space</li>") == 15 * GB / 2,
    "Storage is extracted without picking RAM");
Check(DiskUsage.StorageRequirement("存储空间： 2,048 MB") == 2 * GB &&
      DiskUsage.StorageRequirement("Memory: 8GB / Graphics: 4GB") == 0, "Localized space or no reliable number");
static KV Depot(long size, string os = "", string lang = "", string arch = "") => new()
{
    ["config"] = new KV { ["oslist"] = os, ["language"] = lang, ["osarch"] = arch },
    ["manifests"] = new KV { ["public"] = new KV { ["size"] = size, ["download"] = 5L } }
};
var depots = new KV
{
    ["101"] = Depot(4 * GB),
    ["102"] = Depot(GB, "linux"),
    ["103"] = Depot(2 * GB, "windows", "english"),
    ["104"] = Depot(3 * GB, "windows", "schinese"),
    ["105"] = Depot(10 * GB),
    ["106"] = Depot(4 * MB),
    ["107"] = Depot(100 * MB, "windows", "", "32"),
    ["108"] = Depot(150 * MB, "windows", "", "64"),
    ["109"] = Depot(8 * GB, "windows"),
    ["110"] = Depot(GB, "windows")
};
depots.Sub("105")["dlcappid"] = 56789;
depots.Sub("106")["optional"] = 1;
depots.Sub("109").Sub("config")["steamdeck"] = 1;
depots.Sub("110")["depotfromapp"] = 228980;
Check(DiskUsage.Steam(depots, null) == 7 * GB + 150 * MB, "Windows x64 files, one language, no add-ons");
Check(DiskUsage.Steam(depots, [101, 103, 105, 106]) == 6 * GB, "Package-specific depot selection");
Check(DiskUsage.Steam(new KV { ["106"] = depots["106"] }, null) == 0, "Ignore shared bootstrap data");
var movieGame = new Game { Id = "s43210", Title = "Fictional Cobalt Bay - Deluxe Edition" };
const string good = "Fictional Cobalt Bay Gameplay Walkthrough Part 1 4K 60FPS (No Commentary)";
Check(Gameplay.Score(movieGame, good, 1980) > 0 && Gameplay.Score(movieGame, good, 119) == 0,
    "Prefer substantial gameplay, reject tiny clips");
Check(new[] { "Trailer", "Official", "Launch Trailer", "Teaser", "Cinematic", "All Cutscenes", "Review", "Soundtrack", "宣传片", "预告" }
      .All(term => Gameplay.Score(movieGame, good + " " + term, 1980) == 0), "Reject advertising, reviews and cutscene edits");
Check(Gameplay.Score(movieGame, good.Replace("Bay", "Bay 2"), 1980) == 0 &&
      Gameplay.Score(movieGame, good.Replace("Bay", "Island"), 1980) == 0, "Reject unrelated titles and sequels");
Check(Gameplay.Score(movieGame, good, 1980) > Gameplay.Score(movieGame, good.Replace("4K", "1080p"), 1980),
    "Prefer higher-resolution recordings");
const string still = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/43210/ss_1234567890abcdef1234567890abcdef.1920x1080.jpg";
Check(GameMedia.Still(still, 43210) && !GameMedia.Still(still, 43211) &&
      !GameMedia.Still(still.Replace("ss_", "poster_"), 43210), "Artwork must be a screenshot for this game");
Check(!GameMedia.Still(still.Replace("https:", "http:"), 43210) && !GameMedia.Still(still + "?query", 43210) &&
      !GameMedia.Still(still.Replace(".com/", ".com.example.org/"), 43210), "Reject unknown or insecure image sources");
Check(Gameplay.Parse(movieGame, "not a results page"u8.ToArray()).Count == 0, "Unknown video response fails closed");
Check(GameMedia.Read(movieGame).Films.Length == 0 && GameMedia.Read(movieGame).Shots.Length == 0,
    "Clean public installation contains no personal media");

// A game can have a different edition suffix on the other store. Ambiguity is safer to skip.
var shop = System.Text.Json.JsonSerializer.SerializeToElement(new
{
    items = new[] {
    new { type = "app", name = "Fictional Cobalt Bay - Deluxe Edition", id = 67001 },
    new { type = "app", name = "Fictional Cobalt Bay 2", id = 67002 },
    new { type = "bundle", name = "Fictional Cobalt Bay", id = 67003 }
}
});
Check(GameMedia.MatchCandidate("Fictional Cobalt Bay", shop) == 67001 &&
      GameMedia.MatchCandidate("Fictional Cobalt", shop) == 0 &&
      GameMedia.MatchCandidate("Fictional Cobalt Bay 2", shop) == 67002, "Exact matching across store editions");
var variants = System.Text.Json.JsonSerializer.SerializeToElement(new
{
    items = new[] {
    new { type = "app", name = "Fictional Cobalt Bay - Deluxe Edition", id = 67001 },
    new { type = "app", name = "Fictional Cobalt Bay Ultimate Edition", id = 67002 }
}
});
Check(GameMedia.MatchCandidate("Fictional Cobalt Bay", variants) == 0 && Gameplay.BaseName("Crossgold") == "Crossgold",
    "Ambiguous results and partial words are never auto-selected");
