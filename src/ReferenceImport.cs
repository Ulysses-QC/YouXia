using System.Globalization;
using System.IO.Compression;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using Microsoft.VisualBasic.FileIO;
using static PlayShelf.IO;

namespace PlayShelf;

internal static class ReferenceImport
{
    // A fixed public file, fetched only after explicit confirmation. No account or game data
    // is sent. An upstream change must not silently replace the local index.
    const string Source = "https://raw.githubusercontent.com/johagan94/hltb-dataset-plugin/ee4476326c891976941f17e191096fac7c5dad42/dataset/hltb_dataset.csv";
    const string Digest = "306496D018C54C9A84FF35AEB6BC3103FB93FF41D2DF2E290281042C2A6E2516";
    const int DownloadBytes = 37_035_228;
    const long MaxCsv = 1_500_000_000;

    internal static async Task<string> FetchTimes(CancellationToken ct)
    {
        using var client = new HttpClient(new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false });
        client.Timeout = TimeSpan.FromMinutes(3);
        using var response = await client.GetAsync(Source, HttpCompletionOption.ResponseHeadersRead, ct);
        response.EnsureSuccessStatusCode();
        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        var buffer = new byte[DownloadBytes];
        await stream.ReadExactlyAsync(buffer, ct);
        if (await stream.ReadAsync(new byte[1], ct) != 0 ||
            Convert.ToHexString(SHA256.HashData(buffer)) != Digest)
            throw new InvalidDataException("参考文件与预期版本不符");
        using var data = new MemoryStream(buffer, writable: false);
        return ReadCsv(data, ct);
    }

    internal static string FromFile(string path, CancellationToken ct)
    {
        using var f = File.OpenRead(path);
        if (f.Length > MaxCsv) throw new InvalidDataException("文件过大");
        if (!Path.GetExtension(path).Equals(".zip", StringComparison.OrdinalIgnoreCase))
            return ReadCsv(f, ct);
        using var zip = new ZipArchive(f, ZipArchiveMode.Read);
        var csv = zip.Entries.FirstOrDefault(x => x.Name.Equals("games.csv", StringComparison.OrdinalIgnoreCase)
            || x.Name.Equals("hltb_dataset.csv", StringComparison.OrdinalIgnoreCase));
        if (csv == null || csv.Length > MaxCsv)
            throw new InvalidDataException("压缩包里缺少支持的 CSV 文件，或 CSV 过大");
        using var stream = csv.Open();
        return ReadCsv(stream, ct);
    }

    internal static string ReadCsv(Stream data, CancellationToken ct)
    {
        using var csv = new TextFieldParser(data, Encoding.UTF8, true, true);
        csv.SetDelimiters(",");
        csv.HasFieldsEnclosedInQuotes = true;
        csv.TrimWhiteSpace = false;
        var header = (csv.ReadFields() ?? []).Select(h => h.Trim()).ToList();

        // One public games.csv export omits a delimiter in the header, but not in its rows.
        int joined = header.FindIndex(h => h == "DiscountDLC count");
        if (joined >= 0)
        {
            header[joined] = "Discount";
            header.Insert(joined + 1, "DLC count");
        }

        var columns = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        for (int i = 0; i < header.Count; ++i) columns.TryAdd(header[i], i);
        bool durations = columns.ContainsKey("name") && columns.ContainsKey("main_story");
        bool ratings = new[] { "AppID", "Price", "Positive", "Negative" }.All(columns.ContainsKey);
        if (!durations && !ratings) throw new InvalidDataException("无法识别表头");

        var times = new Dictionary<string, Duration>(StringComparer.Ordinal);
        var ambiguous = new HashSet<string>(StringComparer.Ordinal);
        var prices = new Dictionary<int, Rating>();
        string[] fields = [];
        string Cell(string key) => columns.TryGetValue(key, out int i) && i < fields.Length ? fields[i].Trim() : "";
        int Int(string key) => int.TryParse(Cell(key), NumberStyles.Integer, CultureInfo.InvariantCulture, out var n)
            ? Math.Max(n, 0) : 0;
        double Number(string key) => double.TryParse(Cell(key), NumberStyles.Float, CultureInfo.InvariantCulture, out var n)
            && double.IsFinite(n) ? n : -1;
        int Minutes(string key)
        {
            double hours = Number(key);
            return hours is > 0 and <= 100000 ? Math.Max(1, (int)Math.Round(hours * 60)) : 0;
        }

        int total = 0, malformed = 0;
        while (!csv.EndOfData)
        {
            if (++total > 1_000_000) throw new InvalidDataException("行数超出上限");
            if ((total & 255) == 0) ct.ThrowIfCancellationRequested();
            try { fields = csv.ReadFields() ?? []; }
            catch (MalformedLineException) { malformed++; continue; }
            if (fields.Length != header.Count) { malformed++; continue; }
            if (durations)
            {
                if (Cell("type").ToLowerInvariant() is not ("" or "game" or "compil")) continue;
                var platforms = Cell("platform");
                if (platforms != "" && !platforms.Split(',').Any(s => s.Trim().Equals("PC", StringComparison.OrdinalIgnoreCase)))
                    continue;
                string key = Normal(Short(Cell("name")));
                if (key.Length < 3 || ambiguous.Contains(key)) continue;
                var time = new Duration(Int("id"), Int("release_year"),
                    Minutes("main_story"), Minutes("main_plus_sides"), Minutes("completionist"),
                    Int("main_story_polled"), Int("main_plus_sides_polled"), Int("completionist_polled"));
                if (time.Main == 0 && time.Extra == 0 && time.Complete == 0) continue;
                if (times.TryGetValue(key, out var old) && time != old)
                {
                    // Prefer an unknown time over conflating a remake with its namesake.
                    times.Remove(key);
                    ambiguous.Add(key);
                }
                else times[key] = time;
                continue;
            }

            int id = Int("AppID");
            double price = Number("Price");
            double discount = Number("Discount");
            if (id <= 0 || price is < 0 or > 100000 || discount >= 100) continue;
            if (discount > 0) price /= 1 - discount / 100;
            if (price > 100000) continue;
            int pos = Int("Positive"), neg = Int("Negative");
            long votes = (long)pos + neg;
            if (votes > int.MaxValue) continue;
            int percent = votes > 0 ? (int)Math.Round(100d * pos / votes) : 0;
            bool indie = Cell("Genres").Split(',').Any(t => t.Trim() is "Indie" or "Casual");
            prices[id] = new Rating((int)Math.Round(price * 100), (int)votes, percent, indie);
        }

        ct.ThrowIfCancellationRequested();
        int count = durations ? times.Count : prices.Count;
        if (count == 0 || malformed > total / 20)
            throw new InvalidDataException("没有足够的有效记录");
        if (durations) Catalog.SaveIndex(Catalog.DurationFile, times);
        else Catalog.SaveIndex(Catalog.PriceFile, prices);
        return $"已导入 {count:N0} 条" + (durations ? "时长参考" : "Steam 统计");
    }
}
