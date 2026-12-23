import React from 'react';

export interface DiagramMeta {
  id: string;
  title: string;
  caption: string;
}

export const ALL_DIAGRAMS: DiagramMeta[] = [
  {
    id: 'hashmap-internals',
    title: 'Cơ chế bên trong HashMap (Java 8+)',
    caption: 'Bucket Array (16) -> hash(key) -> Collision LinkedList -> Red-Black Tree (>=8) & Resize 2x khi vượt Load Factor 0.75',
  },
  {
    id: 'jvm-memory',
    title: 'Kiến trúc Bộ nhớ JVM & Vòng đời GC',
    caption: 'Heap (Young Eden/S0/S1 + Old Gen) dùng chung vs Thread Stack riêng từng luồng + Metaspace lưu metadata class',
  },
  {
    id: 'spring-proxy',
    title: 'Spring @Transactional AOP Proxy & Bẫy Self-Invocation',
    caption: 'Gọi từ bean ngoài đi qua Proxy (có mở Transaction) vs gọi this.inner() bỏ qua Proxy (KHÔNG mở Transaction!)',
  },
  {
    id: 'spring-mvc-flow',
    title: 'Luồng xử lý Request trong Spring MVC (DispatcherServlet)',
    caption: 'Front Controller nhận HTTP Request -> HandlerMapping -> Controller -> Service/Repo -> HttpMessageConverter / ViewResolver',
  },
  {
    id: 'btree-index-lock',
    title: 'PostgreSQL B-Tree Index & Khóa dòng chống Deadlock',
    caption: 'B-Tree tìm kiếm O(log N) theo Leftmost Prefix + Khóa dòng SELECT FOR UPDATE theo thứ tự UUID cố định để triệt tiêu Deadlock',
  },
  {
    id: 'structural-patterns-map',
    title: 'Phân biệt nhanh 4 Structural Patterns dễ nhầm nhất',
    caption: 'Facade (Đơn giản hóa) · Adapter (Đổi interface) · Proxy (Kiểm soát truy cập) · Decorator (Xếp chồng hành vi runtime)',
  },
  {
    id: 'behavioural-patterns-map',
    title: 'Sơ đồ nhanh Observer, Command & State vs Strategy',
    caption: 'Observer (1-N notify) · Command (đóng gói lệnh/undo) · State (tự đổi trạng thái) vs Strategy (client chọn thuật toán)',
  },
  {
    id: 'retail-checkout',
    title: 'Kiến trúc Checkout Chống Oversell & Trùng Đơn (AstaVet)',
    caption: 'Idempotency Key (409) -> Deterministic UUID Row Locking -> Atomic Stock Update + Transactional Outbox gửi Email bất đồng bộ',
  },
  {
    id: 'rest-microservices-flow',
    title: 'Kiến trúc Layered REST & Microservices Stateless',
    caption: 'Client (Mobile/Web) -> CDN & API Gateway -> Stateless Services (nhân bản độc lập) -> Redis Cache + Database riêng',
  },
];

export const VisualDiagram: React.FC<{ id: string }> = ({ id }) => {
  const meta = ALL_DIAGRAMS.find((d) => d.id === id);

  const renderSvg = () => {
    switch (id) {
      case 'hashmap-internals':
        return (
          <svg viewBox="0 0 860 255" width="860" height="255">
            <rect width="860" height="255" rx="8" fill="#FFFFFF" />
            <text x="18" y="26" fontSize="13" fontWeight="700" fill="#0F172A">1. Tính chỉ số bucket: index = (n - 1) &amp; (h ^ (h &gt;&gt;&gt; 16))</text>
            <rect x="18" y="42" width="165" height="52" rx="8" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.6" />
            <text x="100" y="64" textAnchor="middle" fontSize="12" fontWeight="700" fill="#312E81">put("SKU-01", 50)</text>
            <text x="100" y="82" textAnchor="middle" fontSize="10.5" fill="#4338CA">hashCode() -&gt; bit-mix</text>
            <line x1="183" y1="68" x2="235" y2="68" stroke="#334155" strokeWidth="1.8" />
            <polygon points="235,68 226,63 226,73" fill="#334155" />

            <text x="295" y="40" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0F172A">Node[] table (cap=16)</text>
            {[0, 1, 2, 3, 4].map((idx) => (
              <g key={idx}>
                <rect x="242" y={50 + idx * 36} width="106" height="32" rx="4" fill={idx === 1 || idx === 3 ? '#ECFDF5' : '#F8FAFC'} stroke={idx === 1 || idx === 3 ? '#059669' : '#94A3B8'} strokeWidth="1.4" />
                <text x="295" y={70 + idx * 36} textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">
                  {idx === 4 ? '... bucket[15]' : `bucket[${idx}]`}
                </text>
              </g>
            ))}

            {/* Bucket 1: LinkedList collision */}
            <line x1="348" y1="102" x2="395" y2="102" stroke="#059669" strokeWidth="1.6" />
            <polygon points="395,102 387,97 387,107" fill="#059669" />
            <rect x="395" y="84" width="115" height="36" rx="6" fill="#ECFDF5" stroke="#059669" strokeWidth="1.4" />
            <text x="452" y="100" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#065F46">Node A (O(1))</text>
            <text x="452" y="114" textAnchor="middle" fontSize="9.5" fill="#047857">hash | k | v | next</text>
            <line x1="510" y1="102" x2="545" y2="102" stroke="#059669" strokeWidth="1.6" />
            <polygon points="545,102 537,97 537,107" fill="#059669" />
            <rect x="545" y="84" width="125" height="36" rx="6" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.4" />
            <text x="607" y="100" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400E">Collision Node B</text>
            <text x="607" y="114" textAnchor="middle" fontSize="9.5" fill="#B45309">equals() kiểm tra trùng</text>

            {/* Bucket 3: Treeify */}
            <line x1="348" y1="174" x2="395" y2="174" stroke="#E11D48" strokeWidth="1.6" />
            <polygon points="395,174 387,169 387,179" fill="#E11D48" />
            <rect x="395" y="148" width="275" height="54" rx="8" fill="#FFF1F2" stroke="#E11D48" strokeWidth="1.5" />
            <text x="532" y="169" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#9F1239">Red-Black Tree (O(log N))</text>
            <text x="532" y="186" textAnchor="middle" fontSize="10" fill="#BE123C">Treeify khi bucket &gt;= 8 VÀ table.length &gt;= 64</text>
            <text x="532" y="198" textAnchor="middle" fontSize="9.5" fill="#881337">(Untreeify khi giảm về &lt;= 6)</text>

            {/* Resize callout */}
            <rect x="692" y="50" width="152" height="152" rx="9" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.4" />
            <text x="768" y="72" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0F172A">Resize / Rehash</text>
            <text x="768" y="94" textAnchor="middle" fontSize="10.5" fill="#334155">Load Factor = 0.75</text>
            <text x="768" y="112" textAnchor="middle" fontSize="10.5" fill="#334155">Threshold = 16 * 0.75</text>
            <text x="768" y="128" textAnchor="middle" fontSize="11" fontWeight="700" fill="#4F46E5">= 12 phần tử</text>
            <text x="768" y="152" textAnchor="middle" fontSize="10" fill="#475569">Vượt ngưỡng -&gt; nhân đôi</text>
            <text x="768" y="168" textAnchor="middle" fontSize="10" fill="#475569">capacity (2^k) &amp; dịch</text>
            <text x="768" y="184" textAnchor="middle" fontSize="10" fill="#475569">chuyển 1 bit cực nhanh</text>

            <text x="18" y="242" fontSize="10.5" fontWeight="600" fill="#B91C1C">Bẫy phỏng vấn: Key mutable đổi field sau khi put -&gt; đổi hashCode -&gt; get() trả null (memory leak)!</text>
          </svg>
        );

      case 'jvm-memory':
        return (
          <svg viewBox="0 0 860 250" width="860" height="250">
            <rect width="860" height="250" rx="8" fill="#FFFFFF" />
            <rect x="16" y="16" width="530" height="218" rx="10" fill="#F8FAFC" stroke="#0284C7" strokeWidth="1.8" />
            <text x="32" y="38" fontSize="12.5" fontWeight="800" fill="#0369A1">SHARED ACROSS ALL THREADS (GC quản lý)</text>

            <rect x="30" y="50" width="500" height="110" rx="8" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.5" />
            <text x="44" y="70" fontSize="12" fontWeight="700" fill="#1E3A8A">HEAP MEMORY (Lưu Object &amp; Array)</text>
            <rect x="44" y="80" width="275" height="68" rx="6" fill="#DCFCE7" stroke="#059669" strokeWidth="1.4" />
            <text x="181" y="98" textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">Young Generation (Minor GC)</text>
            <rect x="54" y="106" width="120" height="32" rx="4" fill="#FFFFFF" stroke="#10B981" />
            <text x="114" y="126" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#065F46">Eden (new Obj)</text>
            <rect x="182" y="106" width="60" height="32" rx="4" fill="#FFFFFF" stroke="#10B981" />
            <text x="212" y="126" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#065F46">S0</text>
            <rect x="248" y="106" width="60" height="32" rx="4" fill="#FFFFFF" stroke="#10B981" />
            <text x="278" y="126" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#065F46">S1</text>

            <line x1="319" y1="114" x2="346" y2="114" stroke="#B45309" strokeWidth="1.8" />
            <polygon points="346,114 338,109 338,119" fill="#B45309" />
            <rect x="346" y="80" width="172" height="68" rx="6" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.4" />
            <text x="432" y="104" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">Old / Tenured Gen</text>
            <text x="432" y="122" textAnchor="middle" fontSize="10" fill="#B45309">Object sống lâu (Major/Mixed GC)</text>
            <text x="432" y="138" textAnchor="middle" fontSize="9.5" fill="#78350F">Đầy -&gt; OutOfMemoryError</text>

            <rect x="30" y="172" width="500" height="48" rx="8" fill="#F3E8FF" stroke="#7C3AED" strokeWidth="1.4" />
            <text x="280" y="194" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#5B21B6">Metaspace (Native Memory — Java 8+ thay PermGen)</text>
            <text x="280" y="210" textAnchor="middle" fontSize="10" fill="#6D28D9">Lưu Class metadata, bytecode, static method definitions</text>

            {/* Thread Private */}
            <rect x="564" y="16" width="280" height="218" rx="10" fill="#FFF1F2" stroke="#E11D48" strokeWidth="1.8" />
            <text x="580" y="38" fontSize="12.5" fontWeight="800" fill="#9F1239">PER-THREAD (Riêng từng luồng)</text>
            <rect x="580" y="52" width="248" height="96" rx="8" fill="#FFFFFF" stroke="#FB7185" strokeWidth="1.4" />
            <text x="704" y="72" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#881337">JVM Stack (Stack Frames)</text>
            <text x="704" y="92" textAnchor="middle" fontSize="10.5" fill="#475569">• Biến cục bộ (primitive + ref)</text>
            <text x="704" y="109" textAnchor="middle" fontSize="10.5" fill="#475569">• Địa chỉ trả về lời gọi hàm</text>
            <text x="704" y="128" textAnchor="middle" fontSize="10" fontWeight="700" fill="#E11D48">Đệ quy vô hạn -&gt; StackOverflowError</text>
            <rect x="580" y="162" width="248" height="58" rx="8" fill="#FFFFFF" stroke="#FB7185" strokeWidth="1.4" />
            <text x="704" y="184" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#881337">PC Register + Native Stack</text>
            <text x="704" y="203" textAnchor="middle" fontSize="10" fill="#475569">Giữ lệnh bytecode hiện tại của thread</text>
          </svg>
        );

      case 'spring-proxy':
        return (
          <svg viewBox="0 0 860 230" width="860" height="230">
            <rect width="860" height="230" rx="8" fill="#FFFFFF" />
            {/* OK Path */}
            <rect x="16" y="16" width="828" height="92" rx="9" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
            <text x="30" y="36" fontSize="12" fontWeight="800" fill="#065F46">ĐÚNG: Gọi từ Bean ngoài -&gt; Đi qua Spring AOP Proxy -&gt; Mở &amp; Commit/Rollback Transaction</text>
            <rect x="30" y="48" width="145" height="46" rx="7" fill="#FFFFFF" stroke="#059669" strokeWidth="1.4" />
            <text x="102" y="75" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0F172A">OrderController</text>
            <line x1="175" y1="71" x2="232" y2="71" stroke="#059669" strokeWidth="1.8" />
            <polygon points="232,71 224,66 224,76" fill="#059669" />
            <rect x="232" y="46" width="240" height="50" rx="7" fill="#D1FAE5" stroke="#047857" strokeWidth="1.8" />
            <text x="352" y="66" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#064E3B">Spring Proxy (CGLIB / JDK)</text>
            <text x="352" y="84" textAnchor="middle" fontSize="10" fill="#065F46">BEGIN TX -&gt; gọi Target -&gt; COMMIT / ROLLBACK</text>
            <line x1="472" y1="71" x2="532" y2="71" stroke="#059669" strokeWidth="1.8" />
            <polygon points="532,71 524,66 524,76" fill="#059669" />
            <rect x="532" y="48" width="290" height="46" rx="7" fill="#FFFFFF" stroke="#059669" strokeWidth="1.4" />
            <text x="677" y="68" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0F172A">OrderService (Target Bean)</text>
            <text x="677" y="85" textAnchor="middle" fontSize="10" fill="#047857">@Transactional placeOrder() hoạt động chuẩn</text>

            {/* BUG Path */}
            <rect x="16" y="122" width="828" height="94" rx="9" fill="#FFF1F2" stroke="#E11D48" strokeWidth="1.5" />
            <text x="30" y="142" fontSize="12" fontWeight="800" fill="#9F1239">BẪY SELF-INVOCATION: outer() gọi this.inner() bên trong cùng class -&gt; BỎ QUA PROXY!</text>
            <rect x="30" y="156" width="220" height="46" rx="7" fill="#FFFFFF" stroke="#FB7185" strokeWidth="1.4" />
            <text x="140" y="175" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">Service.outer() (không TX)</text>
            <text x="140" y="191" textAnchor="middle" fontSize="10" fill="#BE123C">gọi trực tiếp this.inner()</text>
            <line x1="250" y1="179" x2="365" y2="179" stroke="#E11D48" strokeWidth="2" strokeDasharray="5,4" />
            <polygon points="365,179 357,174 357,184" fill="#E11D48" />
            <text x="308" y="170" textAnchor="middle" fontSize="10" fontWeight="700" fill="#E11D48">Bypass Proxy!</text>
            <rect x="365" y="156" width="245" height="46" rx="7" fill="#FFE4E6" stroke="#E11D48" strokeWidth="1.5" />
            <text x="487" y="175" textAnchor="middle" fontSize="11" fontWeight="700" fill="#881337">@Transactional inner()</text>
            <text x="487" y="191" textAnchor="middle" fontSize="10" fill="#BE123C">Annotation bị PHỚT LỜ im lặng</text>
            <rect x="630" y="156" width="196" height="46" rx="7" fill="#FFFFFF" stroke="#059669" strokeWidth="1.4" />
            <text x="728" y="174" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#065F46">Cách sửa chuẩn:</text>
            <text x="728" y="190" textAnchor="middle" fontSize="10" fill="#334155">Tách bean riêng / TransactionTemplate</text>
          </svg>
        );

      case 'spring-mvc-flow':
        return (
          <svg viewBox="0 0 860 205" width="860" height="205">
            <rect width="860" height="205" rx="8" fill="#FFFFFF" />
            {[
              { x: 18, w: 112, t: '1. HTTP Client', s: 'Browser / Mobile', bg: '#EFF6FF', bd: '#2563EB' },
              { x: 162, w: 155, t: '2. DispatcherServlet', s: 'Front Controller', bg: '#ECFDF5', bd: '#059669' },
              { x: 350, w: 148, t: '3. HandlerMapping', s: 'Khớp URL + Method', bg: '#FEF3C7', bd: '#D97706' },
              { x: 530, w: 145, t: '4. @RestController', s: '@Valid + gọi Service', bg: '#EEF2FF', bd: '#4F46E5' },
              { x: 706, w: 136, t: '5. Converter/View', s: 'Jackson JSON / View', bg: '#FDF2F8', bd: '#DB2777' },
            ].map((b, i) => (
              <g key={i}>
                <rect x={b.x} y="38" width={b.w} height="74" rx="9" fill={b.bg} stroke={b.bd} strokeWidth="1.7" />
                <text x={b.x + b.w / 2} y="69" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#0F172A">{b.t}</text>
                <text x={b.x + b.w / 2} y="90" textAnchor="middle" fontSize="10" fill="#475569">{b.s}</text>
                {i < 4 && (
                  <>
                    <line x1={b.x + b.w} y1="75" x2={b.x + b.w + 30} y2="75" stroke="#334155" strokeWidth="1.7" />
                    <polygon points={`${b.x + b.w + 30},75 ${b.x + b.w + 22},70 ${b.x + b.w + 22},80`} fill="#334155" />
                  </>
                )}
              </g>
            ))}
            <rect x="162" y="138" width="513" height="48" rx="8" fill="#FFF1F2" stroke="#E11D48" strokeWidth="1.4" />
            <text x="418" y="159" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#9F1239">Nếu ném Exception (Validation / Domain / Auth) -&gt; @RestControllerAdvice chặn toàn cục</text>
            <text x="418" y="176" textAnchor="middle" fontSize="10.5" fill="#BE123C">Ánh xạ chuẩn sang HTTP 400 / 401 / 403 / 404 / 409 / 500 kèm ProblemDetail (RFC 9457)</text>
          </svg>
        );

      case 'btree-index-lock':
        return (
          <svg viewBox="0 0 860 225" width="860" height="225">
            <rect width="860" height="225" rx="8" fill="#FFFFFF" />
            {/* Left: B-Tree */}
            <rect x="16" y="16" width="405" height="194" rx="9" fill="#F8FAFC" stroke="#0284C7" strokeWidth="1.5" />
            <text x="30" y="37" fontSize="12" fontWeight="800" fill="#0369A1">B-Tree Composite Index (tenant_id, status, created_at)</text>
            <rect x="155" y="48" width="128" height="30" rx="5" fill="#DBEAFE" stroke="#2563EB" />
            <text x="219" y="67" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1E3A8A">Root Page [1..500]</text>
            <line x1="190" y1="78" x2="115" y2="104" stroke="#475569" strokeWidth="1.4" />
            <line x1="248" y1="78" x2="320" y2="104" stroke="#475569" strokeWidth="1.4" />
            <rect x="44" y="104" width="142" height="30" rx="5" fill="#EFF6FF" stroke="#3B82F6" />
            <text x="115" y="123" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1E40AF">Leaf [1..250] -&gt; ctid</text>
            <rect x="248" y="104" width="146" height="30" rx="5" fill="#EFF6FF" stroke="#3B82F6" />
            <text x="321" y="123" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1E40AF">Leaf [251..500] -&gt; ctid</text>
            <text x="30" y="158" fontSize="10.5" fontWeight="700" fill="#059669">✓ Dùng được: WHERE tenant_id = ? AND status = ?</text>
            <text x="30" y="176" fontSize="10.5" fontWeight="700" fill="#E11D48">✗ Bị vô hiệu: WHERE status = ? (bỏ cột trái) hoặc LOWER(col) = ?</text>
            <text x="30" y="195" fontSize="10" fill="#475569">Mẹo: Search LIKE '%abc%' -&gt; dùng pg_trgm GIN Index!</text>

            {/* Right: Deterministic UUID Row Lock */}
            <rect x="438" y="16" width="406" height="194" rx="9" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
            <text x="452" y="37" fontSize="12" fontWeight="800" fill="#065F46">Chống Deadlock &amp; Oversell bằng khóa thứ tự UUID</text>
            <rect x="454" y="50" width="175" height="62" rx="7" fill="#FFF1F2" stroke="#E11D48" />
            <text x="541" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#9F1239">KHÔNG sắp xếp -&gt; DEADLOCK</text>
            <text x="541" y="86" textAnchor="middle" fontSize="9.8" fill="#BE123C">TX1: Lock(A) -&gt; chờ Lock(B)</text>
            <text x="541" y="102" textAnchor="middle" fontSize="9.8" fill="#BE123C">TX2: Lock(B) -&gt; chờ Lock(A)</text>

            <rect x="646" y="50" width="182" height="62" rx="7" fill="#FFFFFF" stroke="#059669" strokeWidth="1.5" />
            <text x="737" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#065F46">Sắp theo UUID -&gt; AN TOÀN</text>
            <text x="737" y="86" textAnchor="middle" fontSize="9.8" fill="#047857">TX1: Lock(A) -&gt; Lock(B)</text>
            <text x="737" y="102" textAnchor="middle" fontSize="9.8" fill="#047857">TX2: chờ Lock(A) rồi mới tới B</text>

            <rect x="454" y="126" width="374" height="68" rx="7" fill="#0F172A" />
            <text x="468" y="147" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#34D399">SELECT * FROM product_variants</text>
            <text x="468" y="165" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#E2E8F0">WHERE id IN (:sortedIds) ORDER BY id</text>
            <text x="468" y="183" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#FBBF24">FOR UPDATE;  -- Khóa dòng theo thứ tự cố định</text>
          </svg>
        );

      case 'structural-patterns-map':
        return (
          <svg viewBox="0 0 860 220" width="860" height="220">
            <rect width="860" height="220" rx="8" fill="#FFFFFF" />
            {[
              { x: 16, y: 16, t: 'FACADE (Đơn giản hóa)', c: '#059669', bg: '#ECFDF5', l1: 'Client -> Facade -> SubA, SubB, SubC', l2: 'Tạo interface MỚI đơn giản hơn, ẩn phức tạp' },
              { x: 440, y: 16, t: 'ADAPTER (Chuyển đổi interface)', c: '#2563EB', bg: '#EFF6FF', l1: 'Client -> Target <|.. Adapter o--> Adaptee', l2: 'Biến đổi 2 interface lệch nhau để khớp nhau' },
              { x: 16, y: 118, t: 'PROXY (Kiểm soát truy cập)', c: '#D97706', bg: '#FFFBEB', l1: 'Client -> Subject <|.. Proxy --> RealSubject', l2: 'GIỮ NGUYÊN interface (Virtual / Protection / Remote)' },
              { x: 440, y: 118, t: 'DECORATOR (Xếp chồng hành vi)', c: '#7C3AED', bg: '#F5F3FF', l1: 'Component <|.. Decorator o--> Component', l2: 'GIỮ NGUYÊN interface, bọc nhiều lớp lúc runtime' },
            ].map((p, i) => (
              <g key={i}>
                <rect x={p.x} y={p.y} width="404" height="86" rx="10" fill={p.bg} stroke={p.c} strokeWidth="1.7" />
                <text x={p.x + 16} y={p.y + 26} fontSize="12.5" fontWeight="800" fill={p.c}>{p.t}</text>
                <text x={p.x + 16} y={p.y + 49} fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="600" fill="#0F172A">{p.l1}</text>
                <text x={p.x + 16} y={p.y + 70} fontSize="10.8" fill="#334155">{p.l2}</text>
              </g>
            ))}
          </svg>
        );

      case 'behavioural-patterns-map':
        return (
          <svg viewBox="0 0 860 220" width="860" height="220">
            <rect width="860" height="220" rx="8" fill="#FFFFFF" />
            {[
              { x: 16, y: 16, t: 'OBSERVER (1-N Notify)', c: '#059669', bg: '#ECFDF5', l1: 'Subject o--> * Observer <|.. ConcreteObserver', l2: 'Subject đổi state -> tự động gọi update() toàn bộ subscriber' },
              { x: 440, y: 16, t: 'COMMAND (Đóng gói yêu cầu)', c: '#2563EB', bg: '#EFF6FF', l1: 'Invoker o--> Command <|.. ConcreteCmd --> Receiver', l2: 'Biến hành động thành object -> hỗ trợ Undo/Redo, Queue, Log' },
              { x: 16, y: 118, t: 'STATE (Hành vi theo trạng thái)', c: '#D97706', bg: '#FFFBEB', l1: 'Context o--> State <|.. StateA / StateB', l2: 'Trạng thái TỰ chuyển tiếp nhau (FSM), thay chuỗi if/else dài' },
              { x: 440, y: 118, t: 'STRATEGY (Hoán đổi thuật toán)', c: '#7C3AED', bg: '#F5F3FF', l1: 'Context o--> Strategy <|.. AlgoA / AlgoB', l2: 'Client CHỦ ĐỘNG truyền thuật toán độc lập vào Context' },
            ].map((p, i) => (
              <g key={i}>
                <rect x={p.x} y={p.y} width="404" height="86" rx="10" fill={p.bg} stroke={p.c} strokeWidth="1.7" />
                <text x={p.x + 16} y={p.y + 26} fontSize="12.5" fontWeight="800" fill={p.c}>{p.t}</text>
                <text x={p.x + 16} y={p.y + 49} fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="600" fill="#0F172A">{p.l1}</text>
                <text x={p.x + 16} y={p.y + 70} fontSize="10.8" fill="#334155">{p.l2}</text>
              </g>
            ))}
          </svg>
        );

      case 'retail-checkout':
        return (
          <svg viewBox="0 0 860 215" width="860" height="215">
            <rect width="860" height="215" rx="8" fill="#FFFFFF" />
            {[
              { x: 16, w: 145, t: '1. Idempotency Check', s: 'Header key + hash\nLệch payload -> 409', bg: '#EEF2FF', bd: '#4F46E5' },
              { x: 188, w: 155, t: '2. Quote Fingerprint', s: 'Tự tính giá từ DB\nChặn sửa giá client', bg: '#FEF3C7', bd: '#D97706' },
              { x: 370, w: 162, t: '3. UUID Row Locking', s: 'SELECT FOR UPDATE\nTránh deadlock & oversell', bg: '#ECFDF5', bd: '#059669' },
              { x: 558, w: 138, t: '4. Save + Outbox', s: 'Cùng 1 DB Transaction\n(Order + Outbox row)', bg: '#EFF6FF', bd: '#2563EB' },
              { x: 722, w: 122, t: '5. Async Worker', s: 'Gửi mail SMTP\nRetry an toàn', bg: '#FDF2F8', bd: '#DB2777' },
            ].map((b, i) => (
              <g key={i}>
                <rect x={b.x} y="32" width={b.w} height="92" rx="9" fill={b.bg} stroke={b.bd} strokeWidth="1.7" />
                <text x={b.x + b.w / 2} y="60" textAnchor="middle" fontSize="11.2" fontWeight="800" fill="#0F172A">{b.t}</text>
                {b.s.split('\n').map((ln, idx) => (
                  <text key={idx} x={b.x + b.w / 2} y={82 + idx * 17} textAnchor="middle" fontSize="9.8" fill="#334155">{ln}</text>
                ))}
                {i < 4 && (
                  <>
                    <line x1={b.x + b.w} y1="78" x2={b.x + b.w + 26} y2="78" stroke="#334155" strokeWidth="1.6" />
                    <polygon points={`${b.x + b.w + 26},78 ${b.x + b.w + 18},73 ${b.x + b.w + 18},83`} fill="#334155" />
                  </>
                )}
              </g>
            ))}
            <rect x="16" y="144" width="828" height="52" rx="8" fill="#F8FAFC" stroke="#CBD5E1" />
            <text x="430" y="166" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0F172A">Case thực chiến từ dự án AstaVet (astavetshop.vn) — 135 Integration Tests + 58 Playwright E2E Tests</text>
            <text x="430" y="184" textAnchor="middle" fontSize="10.5" fill="#475569">Nếu SMTP sập giữa chừng, đơn hàng KHÔNG bị mất và KHÔNG rollback nhờ Transactional Outbox Pattern.</text>
          </svg>
        );

      case 'rest-microservices-flow':
      default:
        return (
          <svg viewBox="0 0 860 205" width="860" height="205">
            <rect width="860" height="205" rx="8" fill="#FFFFFF" />
            <rect x="18" y="34" width="130" height="56" rx="8" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.6" />
            <text x="83" y="66" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1E3A8A">Web / Mobile</text>
            <rect x="18" y="114" width="130" height="56" rx="8" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.6" />
            <text x="83" y="146" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1E3A8A">3rd-Party API</text>

            <line x1="148" y1="62" x2="215" y2="100" stroke="#334155" strokeWidth="1.7" />
            <line x1="148" y1="142" x2="215" y2="104" stroke="#334155" strokeWidth="1.7" />

            <rect x="215" y="42" width="150" height="120" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.7" />
            <text x="290" y="78" textAnchor="middle" fontSize="12" fontWeight="800" fill="#92400E">API Gateway / LB</text>
            <text x="290" y="100" textAnchor="middle" fontSize="10" fill="#B45309">• Auth (JWT) &amp; TLS</text>
            <text x="290" y="118" textAnchor="middle" fontSize="10" fill="#B45309">• Rate Limiting</text>
            <text x="290" y="136" textAnchor="middle" fontSize="10" fill="#B45309">• Routing /v1/...</text>

            <line x1="365" y1="74" x2="435" y2="56" stroke="#059669" strokeWidth="1.7" />
            <line x1="365" y1="102" x2="435" y2="102" stroke="#059669" strokeWidth="1.7" />
            <line x1="365" y1="130" x2="435" y2="148" stroke="#059669" strokeWidth="1.7" />

            {[
              { y: 26, t: 'Order Service (Stateless xN)', db: 'Order DB' },
              { y: 78, t: 'Catalog Service (Stateless xN)', db: 'Redis + DB' },
              { y: 130, t: 'AI / RAG Service (Stateless)', db: 'Vector / LLM' },
            ].map((s, i) => (
              <g key={i}>
                <rect x="435" y={s.y} width="225" height="44" rx="8" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
                <text x="547" y={s.y + 26} textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">{s.t}</text>
                <line x1="660" y1={s.y + 22} x2="705" y2={s.y + 22} stroke="#475569" strokeWidth="1.5" />
                <rect x="705" y={s.y} width="136" height="44" rx="8" fill="#FDF2F8" stroke="#DB2777" strokeWidth="1.4" />
                <text x="773" y={s.y + 26} textAnchor="middle" fontSize="10.8" fontWeight="700" fill="#9D174D">{s.db}</text>
              </g>
            ))}
          </svg>
        );
    }
  };

  return (
    <div className="diagram-box">
      {meta && (
        <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          <strong style={{ fontSize: 13, color: 'var(--text)' }}>{meta.title}</strong>
          <span style={{ fontSize: 11.5, color: 'var(--text-subtle)' }}>{meta.caption}</span>
        </div>
      )}
      {renderSvg()}
    </div>
  );
};
