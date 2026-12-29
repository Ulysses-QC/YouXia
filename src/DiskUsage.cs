using System.Globalization;
using System.Text.RegularExpressions;
using System.Net;
using System.Text.Json;
using static PlayShelf.IO;

namespace PlayShelf;

internal static class DiskUsage
{
    public const long MiB = 1024 * 1024;
    const long MaxBytes = 4L * 1024 * 1024 * MiB;
    sealed record Depot(int Id, string Language, string Arch, long Size, bool Extra, bool Granted);

    // Public-branch uncompressed bytes, never the compressed transfer size.
    // Package depot restrictions suppress region-specific copies of a game.
    public static long Steam(KV depots, HashSet<int>? allowed)
    {
        var parts = new List<Depot>();
        foreach (var (key, node) in depots)
        {
            if (!int.TryParse(key, out int depot) || node is not KV row) continue;
            var cfg = row.Sub("config");
            var os = cfg.S("oslist");
            if (os.Length > 0 && !os.Split(',', StringSplitOptions.TrimEntries).Contains("windows", StringComparer.OrdinalIgnoreCase)) continue;
            if (cfg.N("lowviolence") > 0 || cfg.N("steamdeck") > 0 || cfg.N("optionaldlc") != 0 ||
                row.N("dlcappid") > 0 || row.N("depotfromapp") == 228980) continue;
            var branch = row.Sub("manifests").Sub("public");
            long size = branch.N("size");
            if (size <= 0 || size > MaxBytes) continue;
            parts.Add(new(depot, cfg.S("language").ToLowerInvariant(), cfg.S("osarch"), size,
                row.N("optional") > 0, allowed?.Contains(depot) == true));
        }
        if (parts.Count == 0) return 0;
        if (parts.Any(p => p.Granted && !p.Extra) || parts.All(p => p.Extra) && parts.Any(p => p.Granted))
            parts.RemoveAll(p => !p.Granted);
        // Some older games flag the entire game as optional. Do not discard those.
        if (parts.Any(p => !p.Extra)) parts.RemoveAll(p => p.Extra);
        if (parts.Any(p => p.Arch == "64")) parts.RemoveAll(p => p.Arch == "32");
        string[] langs = ["schinese", "english", "tchinese"];
        var language = langs.FirstOrDefault(lang => parts.Any(p => p.Language == lang));
        if (language == null && parts.All(p => p.Language != "")) language = parts.FirstOrDefault()?.Language;
        long total = 0;
        foreach (var part in parts.Where(x => x.Language == "" || x.Language == language))
        {
            if (total > MaxBytes - part.Size) return 0;
            total += part.Size;
        }
        // Tiny bootstrap depots for an optional or shared base game are not estimates.
        if (total < 16 * MiB && parts.All(p => p.Extra)) return 0;
        return total is >= 65536 and <= MaxBytes ? total : 0;
    }

    // Only inspect a completed Epic installation containing a manifest. No
    // traversal of drive roots, network shares, symlinks or directory junctions.
    public static Dictionary<string, long> Epic(string root)
    {
        var sizes = new Dictionary<string, long>();
        string manifest = Path.Combine(root, "installations.jsonl");
        if (!File.Exists(manifest)) return sizes;
        var folders = new Dictionary<string, string>();
        foreach (var line in Text(manifest).Split('\n', StringSplitOptions.RemoveEmptyEntries))
        {
            try
            {
                var j = JsonSerializer.Deserialize<JsonElement>(line);
                var id = StrId(j.Str("artifactId"));
                if (id == "") continue;
                folders.Remove(id);
                var path = j.Str("dir");
                if (!j.Yes("complete") || !Regex.IsMatch(path, @"^[a-zA-Z]:[\\/]")) continue;
                folders[id] = path;
            }
            catch (JsonException) { }
        }
        foreach (var (id, path) in folders)
        {
            try
            {
                var dir = new DirectoryInfo(path);
                if (dir.Parent == null || !dir.Exists || new DriveInfo(dir.Root.FullName).DriveType == DriveType.Network) continue;
                bool linked = false;
                for (DirectoryInfo? p = dir; p != null; p = p.Parent)
                    if ((p.Attributes & FileAttributes.ReparsePoint) != 0) { linked = true; break; }
                if (linked) continue;
                var marker = new DirectoryInfo(Path.Combine(dir.FullName, ".egstore"));
                if (!marker.Exists || (marker.Attributes & FileAttributes.ReparsePoint) != 0 ||
                    !marker.EnumerateFiles("*.manifest").Any()) continue;
                long size = 0;
                int n = 0;
                var policy = new EnumerationOptions
                {
                    RecurseSubdirectories = true,
                    IgnoreInaccessible = false,
                    AttributesToSkip = FileAttributes.ReparsePoint,
                    MaxRecursionDepth = 64
                };
                foreach (var file in dir.EnumerateFiles("*", policy))
                {
                    if (++n > 500000 || file.Length > MaxBytes - size) { size = 0; break; }
                    size += file.Length;
                }
                if (size >= MiB) sizes[id] = size;
            }
            catch (Exception ex) when (ex is ArgumentException or IOException or UnauthorizedAccessException or NotSupportedException) { }
        }
        return sizes;
    }

    public static long StorageRequirement(string text)
    {
        var plain = Regex.Replace(WebUtility.HtmlDecode(Short(text, 40000)), @"<[^>]*>", " ");
        var hit = Regex.Match(plain, @"(?:\bstorage\b|hard\s*(?:drive|disk)(?:\s+space)?|\bhdd\b|disk space|存储空间|硬盘空间)\s*[:：]?\s*(?:at least |approx\.? |minimum of |up to |available )?(\d{1,6}(?:[.,]\d{1,3})?)\s*(GB|MB|GiB|MiB)\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        if (!hit.Success) return 0;
        var digits = hit.Groups[1].Value;
        digits = Regex.IsMatch(digits, @"^\d{1,3},\d{3}$") ? digits.Replace(",", "") : digits.Replace(',', '.');
        if (!double.TryParse(digits, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var value)) return 0;
        var unit = hit.Groups[2].Value.StartsWith("G", StringComparison.OrdinalIgnoreCase) ? MiB * 1024 : MiB;
        long bytes = (long)Math.Round(value * unit);
        return bytes is >= 65536 and <= MaxBytes ? bytes : 0;
    }
}
