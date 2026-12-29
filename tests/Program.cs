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
Check(game.Meta.Num("m") == 90 && game.Meta.Num("x") == 126 && game.Meta.Num("c") == 180,
    "Time units");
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
