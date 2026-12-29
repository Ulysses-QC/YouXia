using System.Text;
using System.Buffers.Binary;
using System.Text.RegularExpressions;
using static PlayShelf.IO;
namespace PlayShelf;

internal sealed class KV : Dictionary<string, object>
{
    public KV() : base(StringComparer.OrdinalIgnoreCase) { }
    public KV Sub(string k) => TryGetValue(k, out var v) && v is KV obj ? obj : Empty;
    public string S(string k) => TryGetValue(k, out var v) && v is not KV ? v.ToString() ?? "" : "";
    public long N(string k) => long.TryParse(S(k), out long l) ? l : 0;
    public static readonly KV Empty = new();
    public static KV FromText(string raw)
    {
        var lexer = Regex.Matches(raw, "\"(?:\\\\.|[^\"\\\\])*\"|[{}]|//[^\\r\\n]*", RegexOptions.CultureInvariant);
        int n = 0;
        string Next()
        {
            while (n < lexer.Count)
            {
                var word = lexer[n++].Value;
                if (word.StartsWith("//")) continue;
                if (word.StartsWith('"')) return word[1..^1].Replace("\\\\", "\\").Replace("\\\"", "\"");
                return word;
            }
            return "}";
        }
        KV Parse(int depth)
        {
            if (depth > 60) throw new InvalidDataException("配置层次过深");
            var dict = new KV();
            while (n < lexer.Count)
            {
                var name = Next(); if (name == "}") break;
                var word = Next(); dict[name] = word == "{" ? Parse(depth + 1) : word;
            }
            return dict;
        }
        return Parse(0);
    }
}
internal sealed class KvReader(byte[] b)
{
    public int Pos;
    public string[]? Keys;
    int GetInt(int pos) => BinaryPrimitives.ReadInt32LittleEndian(b.AsSpan(pos, 4));
    int ReadInt() { int i = GetInt(Pos); Pos += 4; return i; }
    int Byte() => b[Pos++];
    string ReadString()
    {
        int from = Pos; int until = Array.IndexOf(b, (byte)0, Pos);
        if (until < from) throw new InvalidDataException("VDF 字符串错误");
        Pos = until + 1; return Encoding.UTF8.GetString(b, from, until - from);
    }
    long ReadLong() { long i = BinaryPrimitives.ReadInt64LittleEndian(b.AsSpan(Pos, 8)); Pos += 8; return i; }
    string ReadW()
    {
        int i = Pos; while (Pos < b.Length - 1 && (b[Pos] != 0 || b[Pos + 1] != 0)) Pos += 2;
        string s = Encoding.Unicode.GetString(b, i, Pos - i); Pos += 2; return s;
    }
    KV Tree(int depth = 0)
    {
        if (depth > 48) throw new InvalidDataException("VDF 嵌套过深");
        KV result = new();
        while (Pos < b.Length)
        {
            int t = Byte(); if (t == 8 || t == 11) return result;
            string k = Keys is null ? ReadString() : Keys[ReadInt()];
            result[k] = t switch
            {
                0 => Tree(depth + 1),
                1 => ReadString(),
                2 or 3 or 4 or 6 => ReadInt(),
                5 => ReadW(),
                7 or 10 => ReadLong(),
                _ => throw new InvalidDataException($"VDF 类型 {t} 不受支持")
            };
        }
        return result;
    }
    public Dictionary<int, HashSet<int>> Depots { get; } = new();

    public HashSet<int> AppsInPackages()
    {
        int kind = ReadInt(); Pos += 4;
        if (kind != 0x06565528 && kind != 0x06565527) throw new InvalidDataException("Steam 软件包格式变化");
        var ids = new HashSet<int>();
        while (Pos + 4 <= b.Length)
        {
            var sub = ReadInt(); if (sub == -1) break;
            Pos += kind == 0x06565528 ? 32 : 24;
            KV p = Tree().Sub(sub.ToString());
            KV more = p.Sub("extended");
            if (sub == 0 || more.N("freeweekend") == 1 || more.N("deactivated_demo") == 1 || more.N("alwayscountsasunowned") == 1) continue;
            var depots = p.Sub("depotids").Values.Select(v => int.TryParse(v.ToString(), out var n) ? n : 0)
                .Where(n => n > 0).ToArray();
            foreach (var v in p.Sub("appids").Values)
            {
                if (!int.TryParse(v.ToString(), out int id) || id <= 0) continue;
                ids.Add(id);
                if (!Depots.TryGetValue(id, out var set)) Depots.Add(id, set = new());
                set.UnionWith(depots);
            }
        }
        return ids;
    }
    public IEnumerable<(int, KV)> AppInfos(HashSet<int> filter)
    {
        int kind = ReadInt();
        if (kind == 0x0756442a)
        {
            int n = GetInt(16), indexSize = GetInt(20), strCount = GetInt(24), strBytes = GetInt(28);
            if (n < 0 || n > 200000 || strCount < 0 || strCount > 1000000 || indexSize < 80 * n || indexSize > b.Length - 44) throw new InvalidDataException("索引长度不符");
            int pool = 44 + indexSize, data = pool + strBytes;
            Pos = pool; Keys = new string[strCount];
            for (int i = 0; i < strCount; i++) Keys[i] = ReadString();
            for (int i = 0; i < n; i++)
            {
                int addr = 44 + i * 80; int id = GetInt(addr);
                if (!filter.Contains(id)) continue;
                Pos = data + GetInt(addr + 4) + 20;
                if (Pos < 0 || Pos >= b.Length) throw new InvalidDataException("无法定位游戏资料");
                var app = Tree().Sub("appinfo");
                if (app.N("appid") == id) yield return (id, app);
            }
        }
        else if (kind is 0x07564429 or 0x07564428 or 0x07564427)
        {
            if (kind == 0x07564429)
            {
                Pos = GetInt(8); int m = ReadInt(); if (m < 0 || m > 1000000) throw new InvalidDataException();
                Keys = new string[m]; for (int i = 0; i < m; i++) Keys[i] = ReadString();
            }
            Pos = kind == 0x07564429 ? 16 : 8;
            while (Pos + 8 <= b.Length)
            {
                int id = ReadInt(); if (id == 0) break;
                int size = ReadInt(), next = Pos + size;
                if (size < 40 || next > b.Length) throw new InvalidDataException();
                if (filter.Contains(id))
                {
                    Pos += kind == 0x07564427 ? 40 : 60;
                    var app = Tree().Sub("appinfo"); if (app.N("appid") == id) yield return (id, app);
                }
                Pos = next;
            }
        }
        else throw new InvalidDataException("Steam 缓存版本暂不支持");
    }
}
