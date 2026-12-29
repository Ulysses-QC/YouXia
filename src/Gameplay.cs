using System.Globalization;
using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using static PlayShelf.IO;
namespace PlayShelf;

internal sealed record Recording(string Id, string Title, string Channel, int Seconds);

internal static class Gameplay
{
    private static readonly Regex Deny = new(
        @"\b(trailers?|teaser|commercial|official|reveal|promotion(al)?|announcement|preview|launch video|cinematic(s)?|cut[ -]?scenes?|all endings?|compilation|reaction|impressions?|interview|movie|movies|recap|explained|ending explained|review|comparison|graphics mod|pc test|benchmark|soundtrack|ost|music video|theme song|ambient|ambience|playlist|montage|debut|pre-?alpha|closed beta|tech demo|speedrun|bosses only|all bosses|showcase|ads?|live action|modded|demo|shorts|fan made|behind the scenes|tutorial|tips|unboxing|best moments|edits?|cheats?|hacks?|nsfw|nude|hentai|uncensored)\b|预告|预览|宣传|演示片|先导|发售片|实机演示|剪辑|广告|混剪|全过场|电影版|纯剧情|原声|配乐|片头|片尾|盘点|评测|评鉴|评析|测评|解说版|速通|裸[体露]|色情|予告|トレーラー",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(200));

    private static readonly Regex GameSignal = new(
        @"\b(game[ -]?play|walk[ -]?through|play[ -]?through|long[ -]?play|full game|let'?s play|complete playthrough|first \d+ minutes)\b|实况|实玩|游玩|通关流程|无解说|全流程|実況プレイ",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    private static readonly Regex Suffix = new(
        @"(?:\s*[-:–(]?\s*(?:game of the year|anniversary|standard|definitive|ultimate|complete|legendary|enhanced|special|gold|deluxe|legacy|premium|collector'?s?|platinum|digital deluxe|celebration|goty)(?:\s+edition)?\)?)$",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    internal static string Clean(string name) =>
        Regex.Replace(Short(name).Replace("®", "").Replace("™", "").Replace("©", ""), @"\s+", " ").Trim();
    static string Words(string name) =>
        Regex.Replace(Clean(name).ToLowerInvariant().Normalize(NormalizationForm.FormKC), @"[^\p{L}\p{Nd}]+", " ").Trim();

    internal static string SearchName(Game game)
    {
        var title = Clean(game.Title);
        string alias = game.Meta.Str("videoTitle");
        if (!string.IsNullOrWhiteSpace(alias)) return Clean(alias);
        return BaseName(title);
    }

    internal static string BaseName(string title)
    {
        // Only strip a suffix separated from the title by a word boundary.
        var found = Suffix.Match(title);
        if (!found.Success || found.Index == 0 || char.IsLetterOrDigit(title[found.Index])) return title;
        var trimmed = title[..found.Index].TrimEnd(' ', '-', ':', '–');
        return trimmed.Length >= 3 ? trimmed : title;
    }

    internal static int Score(Game game, string title, int duration)
    {
        if (title.Length is < 4 or > 240 || duration < 300 || duration > 72 * 3600 ||
            Deny.IsMatch(title) || !GameSignal.IsMatch(title)) return 0;
        string label = Words(title);
        string primary = SearchName(game);
        var aliases = new[] { primary, Clean(game.Title), Clean(game.Local ?? ""), Clean(game.Meta.Str("orig")) }
            .Where(s => s.Length >= 2).Select(Words).Where(s => s.Length >= 2).Distinct().ToArray();
        bool exact = false;
        foreach (string a in aliases)
        {
            if (a != Words(primary) && a.Length < 5 || a.Length < 2) continue;
            if (a != Words(primary) && a == Words(game.Meta.Str("orig")) &&
                Words(primary).Length > a.Length + 6 && !game.Meta.Yes("edition")) continue;
            string query = " " + label + " ", term = " " + a + " ";
            int i = query.IndexOf(term, StringComparison.Ordinal);
            if (i < 0 && a.Length >= 6 && (a.Any(ch => ch > 255) || a.Contains(' ')) &&
                Normal(title).Contains(Normal(a), StringComparison.Ordinal))
            {
                // Keep punctuation differences such as F.I.S.T. and FIST, without
                // accepting the next numbered game in the series.
                int pos = Normal(title).IndexOf(Normal(a), StringComparison.Ordinal) + Normal(a).Length;
                if (pos < Normal(title).Length && char.IsAsciiDigit(Normal(title)[pos])) continue;
                exact = true;
                break;
            }
            if (i < 0) continue;
            string before = query[..i].Trim(), after = query[(i + term.Length)..].Trim();
            if (Regex.IsMatch(after, @"^(?:[1-9]\d?|ii|iii|iv|v|vi|vii|viii|ix|xi|xii|mobile|vr|online|resonant|remake|remastered)(?: |$)") &&
                !Regex.IsMatch(after, @"^(?:4 k|8 k|60 fps|30 fps|1 hour|[1-9]\d? minutes)")) continue;
            if (a.Length <= 8 && before.Length > 0 &&
                !Regex.IsMatch(before, @"^(?:pc|ps\d|xbox|4k|8k|hd|60fps|1080p|uhd|gameplay|part 1|full game|no commentary|the|lets play|let s play|playing|longplay|walkthrough|[12]\d{3})(?: |$)")) continue;
            if (a.Length < 5 && after.Length > 0 &&
                !Regex.IsMatch(after, @"^(?:no commentary|full|pc|longplay|4k|8k|gameplay|walkthrough|playthrough|1080p|60fps|ps\d|complete|part |[12]\d{3})")) continue;
            exact = true;
            break;
        }
        if (!exact) return 0;
        int year = game.Release > 0 ? game.Release : (int)game.Meta.Num("year");
        if (Words(primary) is "prey" or "doom" or "tomb raider" or "resident evil 2" or "mafia" or "hitman" or "layers of fear" or "dead space")
        {
            var specific = Regex.Match(label, @"\b(19[89]\d|20[012]\d)\b");
            if (specific.Success && year > 0 && int.Parse(specific.Value) != year) return 0;
        }
        int score = 10;
        bool silent = Regex.IsMatch(label, @"\b(?:no commentary|without commentary|no talking|longplay|no voice|nocommentary)\b|无解说|纯享");
        bool wide = Regex.IsMatch(label, @"\b(?:2160p?\d*|4k\d*|8k\d*|uhd|1440p?\d*|2k)\b");
        bool hd = wide || Regex.IsMatch(label, @"\b(?:hd|fhd|1080p?\d*|fullhd)\b");
        if (!silent && !hd && !Regex.IsMatch(label, @"\b(?:gameplay walkthrough|full game walkthrough|playthrough)\b")) return 0;
        if (Regex.IsMatch(label, @"\b(?:144p|240p|360p|480p|low quality)\b") && !hd) return 0;
        if (silent) score += 28;
        if (wide) score += 28;
        else if (hd) score += 16;
        if (duration >= 1200) score += 7;
        if (duration >= 3600) score += 2;
        if (Regex.IsMatch(label, @"\b(?:gameplay|pc|windows)\b")) score += 6;
        if (Regex.IsMatch(label, @"\b(?:full game|longplay|walkthrough|playthrough|first \d+ minutes|part 1)\b")) score += 6;
        if (Regex.IsMatch(label, @"\b(?:final boss|ending|part [2-9]\d*|dlc|episode [2-9]|finale|chapter [2-9])\b")) score -= 30;
        if (Regex.IsMatch(label, @"\b(?:60 ?fps|4k60|2160p60)\b")) score += 4;
        if (year > 0 && label.Contains(year.ToString(CultureInfo.InvariantCulture))) score += 9;
        return Math.Max(1, score);
    }

    static int Length(string s)
    {
        var fields = s.Trim().Split(':');
        if (fields.Length is < 2 or > 3) return 0;
        int n = 0;
        foreach (var part in fields)
        {
            if (part.Length > 3 || !int.TryParse(part, out int d) || d < 0 || d > 99) return 0;
            n = n * 60 + d;
        }
        return n;
    }
    static string Label(JsonElement value)
    {
        var simple = value.Str("simpleText");
        return simple != "" ? simple : string.Concat(value.Get("runs").Seq().Select(r => r.Str("text")));
    }

    // Read just the public result cards. No account state, cookies, video files,
    // player scripts or private endpoints are used. A changed layout yields no match.
    internal static List<Recording> Parse(Game g, byte[] html)
    {
        ReadOnlySpan<byte> input = html;
        int ix = input.IndexOf("ytInitialData ="u8);
        if (ix < 0) ix = input.IndexOf("ytInitialData="u8);
        if (ix < 0) return [];
        input = input[ix..];
        int start = input.IndexOf((byte)'{');
        if (start < 0 || start > 50) return [];
        var json = new Utf8JsonReader(input[start..], new JsonReaderOptions { MaxDepth = 100 });
        using var doc = JsonDocument.ParseValue(ref json);
        var sections = doc.RootElement.Get("contents").Get("twoColumnSearchResultsRenderer")
            .Get("primaryContents").Get("sectionListRenderer").Get("contents");
        var matches = new List<(Recording film, int score)>();
        foreach (var sec in sections.Seq())
            foreach (var entry in sec.Get("itemSectionRenderer").Get("contents").Seq())
            {
                var v = entry.Get("videoRenderer"); string key = v.Str("videoId");
                if (!Regex.IsMatch(key, @"\A[a-zA-Z0-9_-]{11}\z")) continue;
                string title = Label(v.Get("title"));
                int secs = Length(Label(v.Get("lengthText")));
                int score = Score(g, title, secs);
                if (score <= 0) continue;
                var channel = Label(v.Get("ownerText"));
                if (channel == "") channel = Label(v.Get("longBylineText"));
                matches.Add((new(key, Short(title, 220), Short(channel, 90), secs), score));
            }
        return matches.OrderByDescending(x => x.score).Select(x => x.film).DistinctBy(v => v.Id).Take(6).ToList();
    }

    internal static async Task<List<Recording>> Discover(Game game, CancellationToken token)
    {
        var title = SearchName(game);
        if (title.Length < 2 || game.Incompatible && game.Release == 0) return [];
        string year = game.Release > 0 ? game.Release.ToString() : game.Meta.Str("year");
        string details = title.Length < 13 && year.Length == 4 ? " " + year : "";
        var url = "https://www.youtube.com/results?hl=en&search_query=" +
                  Uri.EscapeDataString(title + details + " gameplay walkthrough 4K no commentary");
        var page = await GameMedia.Fetch(url, 6 * 1024 * 1024, token);
        var cards = Parse(game, page);
        var verified = new List<Recording>();
        foreach (var card in cards.Take(4))
        {
            token.ThrowIfCancellationRequested();
            try
            {
                // Confirm a public, embeddable video and validate its published title again.
                var query = "https://www.youtube.com/oembed?format=json&url=" + Uri.EscapeDataString("https://www.youtube.com/watch?v=" + card.Id);
                var response = JsonSerializer.Deserialize<JsonElement>(await GameMedia.Fetch(query, 32768, token));
                var actual = response.Str("title");
                if (response.Str("type") != "video" || Score(game, actual, card.Seconds) == 0) continue;
                verified.Add(new(card.Id, Short(actual, 220), Short(response.Str("author_name"), 90), card.Seconds));
                if (verified.Count == 2) break;
            }
            catch (Exception e) when (e is HttpRequestException or IOException or JsonException) { }
        }
        return verified;
    }
}
