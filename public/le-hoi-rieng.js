/*
 * Bộ trang trí riêng của WebGIS cảng biển: đường đồng mức, ghim vị trí, hải đồ, tàu và hải đăng.
 * Hình trên trang chỉ vẽ vào các khoảng trống mà giao diện chừa sẵn (data-le-hoi), nên không che chữ hay số liệu.
 * Đi cùng le-hoi.js (lịch bật tắt, né nút, thiệp); tệp này chỉ khai hình và chữ.
 */
window.LE_HOI_RIENG = function (L) {
  "use strict";
  var f = L.f;

  /* ---------- Ghim vị trí ---------- */
  // Ghim hình cây thông, mũi ghim ở gốc tọa độ, cao khoảng 47.
  var THONG = "M0 -44L9 -31H5L13 -20H8L17 -8H4L0 0L-4 -8H-17L-8 -20H-13L-5 -31H-9Z";
  function cayGhim(mau) {
    return "<path d='" + THONG + "' fill='" + mau + "' stroke='#fff' stroke-width='1.4' stroke-linejoin='round'/><circle cy='-19' r='4.4' fill='#fff'/>" + L.star(0, -46, 5, "#ffc93c");
  }
  // Ghim tròn thường, dùng cho năm dịp còn lại.
  function ghimTron(mau) {
    return "<path d='M0 0C-6-10-16-18-16-29a16 16 0 0 1 32 0C16-18 6-10 0 0z' fill='" + mau + "' stroke='#fff' stroke-width='1.4'/><circle cy='-29' r='6.5' fill='#fff'/><circle cy='-29' r='2.6' fill='" + mau + "'/>";
  }
  /* ---------- Cụm đồng mức trên trang ---------- */
  // Các vòng đồng mức nhô lên từ một đường nền, ghim rơi xuống cắm vào. Khung 200x80.
  function cum(mau1, mau2, thong) {
    return function (g) {
      var s = "<svg viewBox='0 0 200 80'>", r = L.rng(41), k, i;
      for (k = 4; k >= 0; k--) {
        var R = 24 + k * 16, truoc = null, d = "M" + (112 - R) + " 78";
        for (i = 0; i <= 8; i++) {
          var a = Math.PI - i / 8 * Math.PI, lech = i === 0 || i === 8 ? 1 : 0.86 + r() * 0.28;
          var p = [112 + Math.cos(a) * R * lech, 78 - Math.sin(a) * R * 0.62 * lech];
          if (truoc) d += "Q" + f(truoc[0]) + " " + f(truoc[1]) + " " + f((truoc[0] + p[0]) / 2) + " " + f((truoc[1] + p[1]) / 2);
          truoc = p;
        }
        d += "L" + (112 + R) + " 78Z";
        s += "<path class='dm' style='animation-delay:" + k * 180 + "ms' d='" + d + "' fill='#3a9a9a' fill-opacity='.07' stroke='#2f7f9d' stroke-opacity='.62' stroke-width='1.3'/>";
      }
      [[112, 72, 1.1, mau1], [70, 75, 0.72, mau2], [152, 75, 0.66, mau2]].forEach(function (p, i) {
        var tre = 900 + i * 420;
        s += "<ellipse class='dm-vong' style='animation-delay:" + (tre + 620) + "ms' cx='" + p[0] + "' cy='" + p[1] + "' rx='" + f(13 * p[2]) + "' ry='" + f(4 * p[2]) + "' fill='none' stroke='" + p[3] + "' stroke-width='1.5'/>";
        s += "<g transform='translate(" + p[0] + " " + p[1] + ") scale(" + p[2] + ")'><g class='dm-ghim' style='animation-delay:" + tre + "ms'>" + (thong ? cayGhim(p[3]) : ghimTron(p[3])) + "</g></g>";
      });
      return s + "</svg>";
    };
  }
  // Điện thoại: khoảng trống hẹp, chỉ cắm một ghim trên một vòng đồng mức cho đủ to để bấm.
  function motGhim(mau, thong) {
    return function () {
      return "<svg viewBox='-23 -50 46 56'><ellipse class='dm-vong' cy='0' rx='20' ry='5' fill='none' stroke='#2f7f9d' stroke-width='1.6'/><g class='dm-ghim'>" + (thong ? cayGhim(mau) : ghimTron(mau)) + "</g></svg>";
    };
  }
  function lop(mau1, mau2, thong) {
    var ve = cum(mau1, mau2, thong), cho = { kieu: "gan", lop: "o-dau", mo: true, vao: "[data-le-hoi=cho-trong]", ax: 0.5, bx: 0.5, ay: 1, by: 1 };
    // khoảng trống ở thanh đầu trang (bảng điều khiển, báo cáo, không gian GIS)
    if (innerWidth < 640) { cho.w = cho.wNho = 36; cho.h = 44; cho.svg = motGhim(mau1, thong); }
    else { cho.w = 200; cho.h = 80; cho.theo = 1; cho.svg = ve; }
    return [
      cho,
      // trang đăng nhập: đứng trên mép khung
      { kieu: "gan", mo: true, vao: "[data-le-hoi=khung]", w: 150, h: 60, ax: 1, bx: 1, ay: 0, by: 1, dy: 2, svg: ve }
    ];
  }
  var CSS = ".dm{animation:dm-lan 1.5s cubic-bezier(.2,.7,.3,1) both;transform-origin:112px 78px}@keyframes dm-lan{from{opacity:0;transform:scale(.4)}}" +
    ".dm-ghim{animation:dm-roi .95s cubic-bezier(.45,0,.7,1) both}@keyframes dm-roi{0%{opacity:0;transform:translateY(-90px)}12%{opacity:1}62%{transform:translateY(0)}76%{transform:translateY(-9px)}88%,100%{transform:translateY(0)}}" +
    ".dm-vong{animation:dm-vong .9s ease-out both}@keyframes dm-vong{0%{opacity:0}20%{opacity:1}100%{opacity:.55}}";

  /* ---------- Áo đỏ Noel: chỉ đổi khung giao diện, không đụng màu bản đồ, biểu đồ và mức cảnh báo ---------- */
  // Ô đang chọn thiết bị, bộ lọc số liệu dùng xanh thông để không bị đọc nhầm thành báo động.
  var AO_DO = "[data-le-hoi=dau]{--card:#9b2d20;--card-foreground:#fff;--background:#86261b;--foreground:#fff;--muted:#86261b;--muted-foreground:#fce4dd;--accent:#7a2117;--accent-foreground:#fff;--border:#b9594b;--input:#b9594b;background-color:#9b2d20!important;border-color:#7f2318!important;color:#fff}" +
    "[data-le-hoi=dau].mb-8{padding:20px 24px;border-radius:12px}" +
    "[data-le-hoi=hieu]{background-color:#7f2318!important}[data-le-hoi=hieu] h1,[data-le-hoi=hieu] button{color:#ffd977!important}" +
    "button.bg-primary,a.bg-primary{background-color:#a5321f!important;border-color:#a5321f!important;color:#fff!important}" +
    "button.bg-primary.rounded-lg.transition-colors:not(.w-full){background-color:#1f5c45!important;border-color:#1f5c45!important}" +
    "[data-le-hoi=dau] button.bg-primary{background-color:#fdf3e7!important;border-color:#fdf3e7!important;color:#7f2318!important}" +
    "button.border-primary.text-primary{color:#a5321f!important;border-color:#a5321f!important}" +
    "[data-le-hoi=logo].bg-blue-600{background-color:#a5321f!important}" +
    ".min-h-screen.bg-slate-100{background-color:#f9eeec!important}" +
    "form p.text-red-600{color:#8a4300!important;background:#fff0df;border-radius:6px;padding:6px 10px}";
  // Trên nền đỏ, đường đồng mức chuyển sang màu kem và ghim viền trắng dày hơn cho rõ.
  var TREN_DO = ".o-dau .dm{fill:#fff;stroke:#ffe3d6;stroke-opacity:.75}.o-dau .dm-vong{stroke:#fff}.o-dau .dm-ghim>path:first-child{stroke-width:2.6}";

  /* ---------- Cảnh cảng trên thiệp (khung 380x360) ---------- */
  function canCau(x, mau) {
    return "<path d='M" + x + " 212v-44h4v44zM" + (x + 22) + " 212v-44h4v44zM" + (x - 20) + " 166h66v5h-66zM" + (x + 10) + " 166v-16h4v16z' fill='" + mau + "'/>" +
      "<path d='M" + (x + 12) + " 150L" + (x - 20) + " 167M" + (x + 12) + " 150L" + (x + 46) + " 167M" + (x - 10) + " 171v14' stroke='" + mau + "' stroke-width='1.4' fill='none'/>" +
      "<circle class='w' style='--p:-" + (x * 29) % 4000 + "ms' cx='" + (x + 12) + "' cy='149' r='2' fill='#ff6b5e'/>";
  }
  // Đường đồng mức méo tự nhiên quanh đảo đèn.
  function vong(cx, cy, rx, ry, seed) {
    var r = L.rng(seed), p = [], i, n = 11;
    for (i = 0; i < n; i++) { var a = i / n * Math.PI * 2, k = 0.86 + r() * 0.3; p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    function giua(i) { var a = p[i % n], b = p[(i + 1) % n]; return f((a[0] + b[0]) / 2) + " " + f((a[1] + b[1]) / 2); }
    var d = "M" + giua(n - 1);
    for (i = 0; i < n; i++) d += "Q" + f(p[i][0]) + " " + f(p[i][1]) + " " + giua(i);
    return d + "z";
  }
  var DONG = "M0 318C58 300 96 336 162 322S272 298 380 316M0 340C74 322 118 356 196 342S300 326 380 342";
  // Trời, bờ cảng, biển và hải đồ. o: troi (3 màu), bien (2 màu), bo (màu bờ), sao (số sao), sau (hình nằm sau bờ cảng)
  function nen(o) {
    var s = L.sky(o.troi[0], o.troi[1], o.troi[2], "<linearGradient id='bien' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='" + o.bien[0] + "'/><stop offset='1' stop-color='" + o.bien[1] + "'/></linearGradient>");
    s += L.stars(o.sao, 130) + (o.sau || "");
    s += canCau(26, o.bo) + canCau(88, o.bo) + "<path d='M0 204h146l12 8H0z' fill='" + o.bo + "'/>";
    for (var i = 0; i < 9; i++) s += L.win(8 + i * 15, 206, 4, 3, "#ffd27a", i);
    s += "<path d='M0 212h380v148H0z' fill='url(#bien)'/>";
    s += "<path d='" + vong(324, 232, 46, 14, 11) + vong(324, 236, 74, 27, 23) + vong(322, 240, 108, 44, 5) + DONG + "M0 232C36 226 52 246 92 242S130 230 148 236' fill='none' stroke='#9fe0d4' stroke-opacity='.3' stroke-width='1.1'/>";
    return s;
  }
  function haiDang(o) { // chân tháp ở (323, 212)
    var s = "<path d='M282 226q18-20 42-18q28-1 50 18z' fill='" + o.dao + "'/><path d='M308 212l6-98h18l6 98z' fill='#eef3f2'/><path d='M310.8 166h24.4l1.1 18h-26.6zM313 130h20l1 16h-22z' fill='" + o.vach + "'/><path d='M309 108h28v6h-28z' fill='#14303f'/>";
    return s + L.win(315, 93, 16, 15, "#ffe08a", 2) + "<path d='M311 93l12-14 12 14z' fill='" + o.vach + "'/>" + (o.tuyet ? "<path d='M314.500 89l8.500-10 8.500 10-4-1.500-4.500 3-4-3z' fill='#fff'/>" : "");
  }
  function thung(x, y, cw, ch, mau) { // một công-ten-nơ
    return "<path d='M" + f(x + 0.6) + " " + f(y + 0.6) + "h" + (cw - 1.2) + "v" + (ch - 1.2) + "h-" + (cw - 1.2) + "z' fill='" + mau + "'/><path d='M" + f(x + cw * 0.26) + " " + (y + 3) + "v" + (ch - 6) + "M" + f(x + cw * 0.5) + " " + (y + 3) + "v" + (ch - 6) + "M" + f(x + cw * 0.74) + " " + (y + 3) + "v" + (ch - 6) + "' stroke='#000' stroke-opacity='.18' stroke-width='1.6'/>";
  }
  function thanTau(vo) {
    var s = "<path d='M268 280v-44h32v44z' fill='#e8eef0'/><path d='M278 236v-13h11v13z' fill='" + vo + "'/><path d='M265 236h38v-4h-38z' fill='#c4d0d5'/>";
    for (var k = 0; k < 3; k++) s += L.win(272 + k * 9, 242, 6, 6, "#ffd27a", k + 3) + L.win(272 + k * 9, 256, 6, 6, "#ffd27a", k + 5);
    return s + "<path d='M56 280h268l-24 30H78z' fill='" + vo + "'/><path d='M56 280h268l-4 5H60z' fill='#14283a'/>";
  }
  function song(nuoc) {
    return "<path d='M0 302q24-8 48 0t48 0t48 0t48 0t48 0t48 0t48 0t48 0v58H0z' fill='" + nuoc + "' opacity='.92'/><path d='" + DONG + "' fill='none' stroke='#9fe0d4' stroke-opacity='.26' stroke-width='1.1'/>";
  }
  function haiPhao(mau1, mau2) {
    return "<path d='M36 330h18v-24H36z' fill='" + mau1 + "'/><path d='M36 316h18v5H36z' fill='#fff'/><path d='M28 331h34' stroke='#9fe0d4' stroke-width='2' stroke-linecap='round'/>" + L.win(42, 298, 6, 7, "#ffe08a", 1) +
      "<path d='M326 336l12-28 12 28z' fill='" + mau2 + "'/><path d='M321 337h34' stroke='#9fe0d4' stroke-width='2' stroke-linecap='round'/>" + L.win(335, 300, 6, 7, "#ffe08a", 4);
  }
  // Xếp hàng theo các hàng, hàng đầu ở sát boong. Mỗi hàng là danh sách cột trong soCot cột, canh giữa tại cx.
  function xep(hang, soCot, cx, cw, ch, mau) {
    var s = "";
    hang.forEach(function (cot, h) { cot.forEach(function (c) { s += thung(cx - soCot * cw / 2 + c * cw, 280 - (h + 1) * ch, cw, ch, mau(h, c)); }); });
    return s;
  }

  function canhNoel() {
    var s = nen({ troi: ["#08172b", "#153e57", "#5b9a9a"], bien: ["#17536a", "#0a2539"], bo: "#0b2436", sao: 46, sau: "<circle cx='58' cy='58' r='17' fill='#fdf0c4'/><circle cx='66' cy='52' r='15' fill='#0c2137'/><path class='w' style='--p:0ms' d='M320 100L0 34v70z' fill='#ffe9a8' opacity='.14'/>" });
    s += haiDang({ dao: "#0e2c3d", vach: "#c8323c", tuyet: true });
    var xanh = ["#2f9e6a", "#22805a", "#3aae7a"], khac = { "0-1": "#d8343c", "1-3": "#e9a93a", "2-0": "#e9a93a", "3-2": "#d8343c", "4-0": "#d8343c" };
    var den = "", cw = 27, ch = 16, cx = 170;
    for (var h = 0; h < 6; h++) for (var c = 0; c < 6 - h; c++) {
      var x = cx - (6 - h) * cw / 2 + c * cw, y = 280 - (h + 1) * ch;
      s += thung(x, y, cw, ch, khac[h + "-" + c] || xanh[(h + c) % 3]);
      den += "<circle class='w' style='--p:-" + ((h * 7 + c) * 431) % 4000 + "ms' cx='" + f(x + 2) + "' cy='" + y + "' r='2.2' fill='" + ["#ffd27a", "#fff3cf", "#ff8a6b"][(h + c * 2) % 3] + "'/>";
    }
    s += den + L.star(cx, 280 - 6 * ch - 9, 11, "#ffd45c") + thanTau("#a8303a") + song("#0e334a") + haiPhao("#d8343c", "#2f9e6a");
    return L.pic("Tàu container xếp hàng thành hình cây thông vào cảng đêm Giáng sinh, bên ngọn hải đăng", s);
  }

  // Tết: công-ten-nơ xếp thành cây quất, cành đào, đèn lồng trên cần cẩu, pháo hoa.
  function canhTet() {
    var s = nen({ troi: ["#2c0a22", "#8f2436", "#e8955a"], bien: ["#6d2236", "#2d0c1c"], bo: "#3a1024", sao: 24, sau: L.burst(196, 70, 40, "#ffd27a") + L.burst(268, 120, 28, "#ff9db4") + L.burst(120, 110, 24, "#ffb457") });
    s += haiDang({ dao: "#3a1024", vach: "#c8323c" });
    s += "<path d='M148 280l5-18h34l5 18z' fill='#c8323c'/><path d='M151 270h38' stroke='#f4c65c' stroke-width='2.400'/>";
    var hang = [[1, 2, 3], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4], [1, 2, 3], [2]], qua = "";
    hang.forEach(function (cot, h) {
      cot.forEach(function (c) {
        var x = 170 - 5 * 27 / 2 + c * 27, y = 262 - (h + 1) * 16;
        s += thung(x, y, 27, 16, ["#2f8a4e", "#257442", "#3a9a58"][(h + c) % 3]);
        qua += "<circle class='w' style='--p:-" + ((h * 5 + c) * 517) % 4000 + "ms' cx='" + f(x + ((h + c) % 2 ? 8 : 19)) + "' cy='" + (y + (c % 2 ? 5 : 11)) + "' r='4' fill='#ff9d1f'/>";
      });
    });
    s += qua + thanTau("#b8323c") + song("#3d1226") + haiPhao("#d8232f", "#e9a93a");
    s += "<path d='M14 171v10M58 171v10M76 171v10M120 171v10' stroke='#e6b450' stroke-width='1.2'/>" + L.lantern(14, 193, 8, "#d8232f", "#8f121d") + L.lantern(58, 193, 8, "#e9a93a", "#a8641a") + L.lantern(76, 193, 8, "#d8232f", "#8f121d") + L.lantern(120, 193, 8, "#e9a93a", "#a8641a");
    s += "<g fill='none' stroke='#4a261c' stroke-linecap='round'><path d='M-6 34Q56 40 96 74T168 86' stroke-width='5'/><path d='M40 40Q62 70 54 104M92 70Q104 98 132 102' stroke-width='2.8'/></g>";
    var r = L.rng(8);
    [[14, 36], [36, 52], [58, 48], [52, 76], [56, 104], [80, 58], [96, 82], [112, 96], [132, 102], [124, 82], [146, 84], [168, 86], [70, 34], [26, 62]].forEach(function (p, i) { s += L.bloom(p[0], p[1], 8 + r() * 5, i % 3 ? "#ff9db4" : "#ffc3d0", "#c8324f", 5, r() * 72, 0.44); });
    return L.pic("Tàu chở cây quất xếp bằng công-ten-nơ cập cảng ngày Tết, có cành đào, đèn lồng và pháo hoa", s);
  }

  // 8/3: công-ten-nơ xếp thành trái tim, hoa hồng nổi trước mũi tàu.
  function canh83() {
    var s = nen({ troi: ["#4b4478", "#d9849c", "#ffd9b8"], bien: ["#80618c", "#332a52"], bo: "#43325c", sao: 12, sau: "<circle cx='190' cy='190' r='74' fill='#ffe6c4' opacity='.6'/>" });
    s += haiDang({ dao: "#3d2f55", vach: "#d94c66" });
    var hong = ["#e8566b", "#f48a9a", "#d63f62"];
    s += xep([[3], [2, 3, 4], [1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6], [1, 2, 4, 5]], 7, 170, 25, 17, function (h, c) { return hong[(h * 2 + c) % 3]; });
    s += thanTau("#8d3a62") + song("#3a2f5c") + haiPhao("#d94c66", "#f18da0");
    [[104, 332, 11], [132, 344, 8], [206, 336, 10], [236, 348, 7], [272, 330, 9]].forEach(function (p, i) { s += L.rose(p[0], p[1], p[2], i % 2 ? "#f48a9a" : "#e8566b", "#b9283f", "#fff0ea"); });
    return L.pic("Tàu chở hàng xếp thành hình trái tim lúc bình minh, hoa hồng nổi trên mặt nước", s);
  }

  // 2/9: cờ Tổ quốc đúng tỉ lệ 2:3 trên cột tàu, pháo hoa trên bến.
  function canh29() {
    var s = nen({ troi: ["#0a1033", "#2a2a62", "#b4503f"], bien: ["#232c5e", "#0d1333"], bo: "#141a3e", sao: 34, sau: L.burst(70, 74, 44, "#ffd27a") + L.burst(276, 56, 36, "#ff8a6b") + L.burst(206, 34, 24, "#ffe9b8") });
    s += haiDang({ dao: "#141a3e", vach: "#da251d" });
    var mau = ["#3f6f8f", "#55808a", "#2f5878"];
    s += xep([[0, 1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5]], 7, 170, 27, 16, function (h, c) { return mau[(h + c) % 3]; });
    s += "<path d='M122 248V120' stroke='#e9dcc0' stroke-width='3' stroke-linecap='round'/>" + L.flag(124, 122, 108, 0);
    s += thanTau("#a8303a") + song("#101640") + haiPhao("#da251d", "#e9a92a");
    return L.pic("Tàu treo cờ Tổ quốc vào cảng đêm Quốc khánh, pháo hoa trên bến", s);
  }

  // Trung thu: trăng rằm, đèn ông sao trên cột tàu, đèn lồng giăng từ mũi đến đuôi, hoa đăng trên nước.
  function canhTrungThu() {
    var s = nen({ troi: ["#0b1238", "#2c2a66", "#86608e"], bien: ["#2b3a72", "#10163c"], bo: "#171c46", sao: 40, sau: "<circle cx='112' cy='88' r='62' fill='#fff2c4' opacity='.16'/><circle cx='112' cy='88' r='44' fill='#fff0bd'/><g fill='#ecd894' opacity='.7'><circle cx='99' cy='77' r='8'/><circle cx='127' cy='97' r='11'/><circle cx='108' cy='110' r='5'/></g>" });
    s += haiDang({ dao: "#171c46", vach: "#c8323c" });
    var am = ["#c8553d", "#d9902f", "#9a4f7a"];
    s += xep([[0, 1, 2, 3, 4, 5, 6], [2, 3, 4]], 7, 170, 27, 16, function (h, c) { return am[(h + c) % 3]; });
    s += "<path d='M170 248V160' stroke='#e9dcc0' stroke-width='3'/>" + L.starLantern(170, 150, 24);
    s += "<path d='M60 280Q110 224 170 176Q228 224 282 236' fill='none' stroke='#e9dcc0' stroke-width='1'/>";
    [[92, 252, "#e2433b", "#96202a"], [122, 224, "#f0a63a", "#a8641a"], [148, 200, "#e05a8a", "#93294f"], [196, 204, "#3fa596", "#1f6b62"], [228, 224, "#f0a63a", "#a8641a"], [256, 236, "#e2433b", "#96202a"]].forEach(function (p) { s += L.lantern(p[0], p[1], 9, p[2], p[3]); });
    s += thanTau("#8a3560") + song("#151c4a");
    [[46, 326], [96, 342], [154, 330], [226, 346], [286, 328], [338, 342]].forEach(function (p, i) {
      s += "<ellipse cx='" + p[0] + "' cy='" + (p[1] + 6) + "' rx='16' ry='3' fill='#ffcf70' opacity='.28'/><path d='M" + (p[0] - 11) + " " + (p[1] + 4) + "q11 7 22 0l-4-5h-14z' fill='#d9567a'/>" + L.win(p[0] - 3, p[1] - 9, 6, 9, "#ffd98c", i);
    });
    return L.pic("Đêm Trung thu ở cảng: trăng rằm, tàu treo đèn ông sao và đèn lồng, hoa đăng trên mặt nước", s);
  }

  // 20/11: ngọn hải đăng ở giữa soi đường, như người thầy.
  function canh2011() {
    var s = nen({ troi: ["#241d3d", "#8a4f3c", "#f2b866"], bien: ["#6a4a48", "#251a2c"], bo: "#33223a", sao: 22 });
    s += "<g fill='#ffe9a8' opacity='.2'><path class='w' style='--p:0ms' d='M190 56L0 8v92z'/><path class='w' style='--p:-2000ms' d='M190 56L380 8v92z'/></g>";
    s += "<g transform='translate(190 232) scale(1.45) translate(-323 -220)'>" + haiDang({ dao: "#33223a", vach: "#c8742a" }) + "</g>";
    var vang = ["#e9a93a", "#d98a2a", "#f2c14e"];
    s += "<g transform='translate(-2 132) scale(.5)'>" + xep([[0, 1, 2, 3, 4, 5], [1, 2, 3, 4], [2, 3]], 6, 160, 27, 16, function (h, c) { return vang[(h + c) % 3]; }) + thanTau("#8d5a3c") + "</g>";
    s += song("#2b1e32");
    [[156, 232, 8], [173, 238, 6], [209, 237, 8], [226, 233, 6], [142, 238, 5]].forEach(function (p) { s += L.bloom(p[0], p[1], p[2], "#ffce3d", "#b5651d", 13, p[0], 0.2); });
    s += haiPhao("#c8742a", "#d9a21f");
    return L.pic("Ngọn hải đăng soi đường cho con tàu nhỏ lúc hoàng hôn, hoa cúc vàng dưới chân tháp", s);
  }

  /* ---------- Thứ rơi của Noel: ghim cây thông, thưa ---------- */
  function ghimRoi(g, mau, i) {
    if (i > 1) return; // chỉ hai trong sáu "hạt" được vẽ
    g.translate(0, 18); g.scale(0.76, 0.76);
    g.lineWidth = 2; g.strokeStyle = "#fff"; g.lineJoin = "round";
    var t = new Path2D(THONG); g.stroke(t); g.fill(t);
    g.fillStyle = "#fff"; g.beginPath(); g.arc(0, -19, 4.4, 0, Math.PI * 2); g.fill();
  }

  /* ---------- Khai từng dịp ---------- */
  var dip = {
    noel: { mau: ["#d8343c", "#2f9e6a"], scene: canhNoel, card: ["#0e2638", "#c4dde2"], nutMau: ["#8ed8c8", "#0b2231"],
      fall: { draw: ghimRoi, size: [17, 25], spin: 0 }, colors: ["#2f9e6a", "#d8343c", "#000", "#000", "#000", "#000"], nut: ["Thả thêm ghim", "Drop more pins"],
      vi: { h: "Giáng sinh an lành", p: "Chúc anh chị mùa lễ ấm áp, tàu về bến bình an." }, en: { h: "Merry Christmas", p: "A warm holiday to you, and safe passage to every vessel." } },
    tet: { mau: ["#d8232f", "#e9a93a"], scene: canhTet, card: ["#3d1226", "#f3d3c4"] }, // lời chúc Tết dùng bản chung (tự ghi can chi)
    "8-3": { mau: ["#d94c66", "#f18da0"], scene: canh83, card: ["#3a2f5c", "#f1dbe6"],
      vi: { h: "Mừng ngày 8 tháng 3", p: "Chúc các chị luôn vui khoẻ, mọi chuyến đi đều xuôi gió." }, en: { h: "Happy Women's Day", p: "Joy, good health and fair winds to every woman." } },
    "2-9": { mau: ["#da251d", "#e9a92a"], scene: canh29, card: ["#101640", "#e4dcf2"] },
    "trung-thu": { mau: ["#e2433b", "#e99a2e"], scene: canhTrungThu, card: ["#151c4a", "#ded8f0"],
      vi: { h: "Trung thu đoàn viên", p: "Chúc anh chị đêm rằm sum vầy, trăng sáng khắp bến bờ." }, en: { h: "Happy Mid-Autumn", p: "A warm full-moon night to you and your family." } },
    "20-11": { mau: ["#c8742a", "#d9a21f"], scene: canh2011, card: ["#2b1e32", "#f2dfc2"],
      vi: { h: "Tri ân thầy cô", p: "Cảm ơn những ngọn hải đăng đã dẫn lối cho bao chuyến đi." }, en: { h: "Thank you, teachers", p: "Like a lighthouse, you have guided so many journeys." } }
  };
  // Noel: áo đỏ, mũ trên tên hệ thống và biểu tượng đăng nhập, tuyết đọng ở mép dưới thanh đầu trang.
  dip.noel.trang = AO_DO;
  dip.noel.logo = "[data-le-hoi=logo]";
  dip.noel.tuyet = { o: "dau", vao: "[data-le-hoi=dau]", hat: 17, h: 10, hNho: 8 };
  Object.keys(dip).forEach(function (id) {
    var o = dip[id], thong = id === "noel";
    o.garland = false; o.lop = lop(o.mau[0], o.mau[1], thong); o.css = CSS; o.orn = false; // chính cụm đồng mức mở thiệp
    delete o.mau;
  });
  dip.noel.css += TREN_DO;
  // Chữ WEBGIS nằm ngang nên mũ đội lên chữ đầu.
  dip.noel.lop.push({ kieu: "gan", lop: "mu", vao: "[data-le-hoi=logo-chu]", w: 34, h: 28, wNho: 34, ax: 0.09, ay: 0, bx: 0.5, by: 0.8, svg: function () { return L.mu("noel"); } });
  return dip;
};
