/*
 * Bộ trang trí riêng của WebGIS cảng biển: luồng phao, ghim bản đồ, hải đồ.
 * Đi cùng le-hoi.js (lịch bật tắt, né nút, thiệp); tệp này chỉ khai hình và chữ.
 */
window.LE_HOI_RIENG = function (L) {
  "use strict";
  var f = L.f;

  // Hai đường sóng như đường đẳng sâu trên hải đồ, phao đỏ (hình trụ) và phao xanh (hình nón) nổi xen kẽ.
  // Cả dây chỉ sâu khoảng 20px để không che tab hay ô nhập ngay dưới thanh đầu trang.
  function phao(tru, non) {
    return function (g) {
      function song(y, a, ph) {
        var d = "M0 " + f(y + a * Math.sin(ph));
        for (var x = 8; x <= g.w + 8; x += 8) d += "L" + x + " " + f(y + a * Math.sin(x / 22 + ph));
        return d;
      }
      var s = "<g class='n'><path d='" + song(14, 2.2, 0) + "' fill='none' stroke='#3a87a8' stroke-width='1.6'/>" +
        "<path d='" + song(18, 1.5, 2.4) + "' fill='none' stroke='#7fbfb3' stroke-width='1'/></g>";
      var n = Math.max(3, Math.floor(g.w / (g.small ? 48 : 74)));
      for (var k = 0; k < n; k++) {
        var x = (k + 0.5) * g.w / n, y = 14 + 2.2 * Math.sin(x / 22);
        s += "<g class='n'>" + (k % 2
          ? "<path d='M" + f(x - 5.5) + " " + f(y) + "L" + f(x) + " " + f(y - 11) + "L" + f(x + 5.5) + " " + f(y) + "z' fill='" + non + "'/>"
          : "<path d='M" + f(x - 4.5) + " " + f(y - 10) + "h9v10h-9z' fill='" + tru + "'/><path d='M" + f(x - 4.5) + " " + f(y - 6) + "h9v2.4h-9z' fill='#fff'/>") + "</g>";
        s += L.lit(x, y - 12, 10, k, n, "<circle cx='" + f(x) + "' cy='" + f(y - 12) + "' r='2.4' fill='#ffdc7c' stroke='#ee9a1c' stroke-width='.8'/>");
      }
      return s;
    };
  }

  // Ghim vị trí có hoa la bàn.
  function ghim(mau, tuyet) {
    return function () {
      return L.orna("<path d='M23 9v4' stroke='#b98a34' stroke-width='1.7'/><path d='M23 56C17 46 7 38 7 27a16 16 0 0 1 32 0c0 11-10 19-16 29z' fill='" + mau + "'/>" +
        "<circle cx='23' cy='28' r='9.5' fill='#fff'/><path d='M23 19.5l2.2 6.3 6.3 2.2-6.3 2.2-2.2 6.3-2.2-6.3-6.3-2.2 6.3-2.2z' fill='#1d5a78'/><circle cx='23' cy='28' r='1.8' fill='" + mau + "'/>" +
        (tuyet ? "<path d='M9 21c2.600-6.500 7.600-10 14-10s11.400 3.500 14 10c-2.500-1.600-4.500 1.800-7 .4s-4.500 1.400-7 .2-4.500-2.800-7-.4-4.500-1.6-7-.2z' fill='#fff'/>" : ""));
    };
  }

  function canCau(x) {
    return "<path d='M" + x + " 212v-44h4v44zM" + (x + 22) + " 212v-44h4v44zM" + (x - 20) + " 166h66v5h-66zM" + (x + 10) + " 166v-16h4v16z' fill='#0b2436'/>" +
      "<path d='M" + (x + 12) + " 150L" + (x - 20) + " 167M" + (x + 12) + " 150L" + (x + 46) + " 167M" + (x - 10) + " 171v14' stroke='#0b2436' stroke-width='1.4' fill='none'/>" +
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

  function canhNoel() {
    var s = L.sky("#08172b", "#153e57", "#5b9a9a", "<linearGradient id='bien' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#17536a'/><stop offset='1' stop-color='#0a2539'/></linearGradient>");
    s += L.stars(46, 130) + "<circle cx='58' cy='58' r='17' fill='#fdf0c4'/><circle cx='66' cy='52' r='15' fill='#0c2137'/>";
    s += "<path class='w' style='--p:0ms' d='M320 100L0 34v70z' fill='#ffe9a8' opacity='.14'/>";
    // bờ cảng và cần cẩu
    s += canCau(26) + canCau(88) + "<path d='M0 204h146l12 8H0z' fill='#0b2436'/>";
    for (var i = 0; i < 9; i++) s += L.win(8 + i * 15, 206, 4, 3, "#ffd27a", i);
    s += "<path d='M0 212h380v148H0z' fill='url(#bien)'/>";
    // hải đồ: đường đẳng sâu
    var d = vong(324, 232, 46, 14, 11) + vong(324, 236, 74, 27, 23) + vong(322, 240, 108, 44, 5) +
      "M0 318C58 300 96 336 162 322S272 298 380 316M0 340C74 322 118 356 196 342S300 326 380 342M0 232C36 226 52 246 92 242S130 230 148 236";
    s += "<path d='" + d + "' fill='none' stroke='#7fd1c0' stroke-opacity='.34' stroke-width='1.1'/>";
    // đảo đèn và hải đăng
    s += "<path d='M282 226q18-20 42-18q28-1 50 18z' fill='#0e2c3d'/>";
    s += "<path d='M308 212l6-98h18l6 98z' fill='#eef3f2'/><path d='M310.8 166h24.4l1.1 18h-26.6zM313 130h20l1 16h-22z' fill='#c8323c'/><path d='M309 108h28v6h-28z' fill='#14303f'/>";
    s += L.win(315, 93, 16, 15, "#ffe08a", 2) + "<path d='M311 93l12-14 12 14z' fill='#c8323c'/><path d='M314.500 89l8.500-10 8.500 10-4-1.500-4.500 3-4-3z' fill='#fff'/>";
    // tàu container, hàng xếp thành cây thông
    var xanh = ["#2f9e6a", "#22805a", "#3aae7a"], khac = { "0-1": "#d8343c", "1-3": "#e9a93a", "2-0": "#e9a93a", "3-2": "#d8343c", "4-0": "#d8343c" };
    var den = "", cw = 27, ch = 16, cx = 170, day = 280;
    for (var h = 0; h < 6; h++) for (var c = 0; c < 6 - h; c++) {
      var x = cx - (6 - h) * cw / 2 + c * cw, y = day - (h + 1) * ch;
      s += "<path d='M" + f(x + 0.6) + " " + f(y + 0.6) + "h" + (cw - 1.2) + "v" + (ch - 1.2) + "h-" + (cw - 1.2) + "z' fill='" + (khac[h + "-" + c] || xanh[(h + c) % 3]) + "'/>";
      s += "<path d='M" + f(x + 7) + " " + (y + 3) + "v10M" + f(x + 13.5) + " " + (y + 3) + "v10M" + f(x + 20) + " " + (y + 3) + "v10' stroke='#000' stroke-opacity='.18' stroke-width='1.6'/>";
      den += "<circle class='w' style='--p:-" + ((h * 7 + c) * 431) % 4000 + "ms' cx='" + f(x + 2) + "' cy='" + y + "' r='2.2' fill='" + ["#ffd27a", "#fff3cf", "#ff8a6b"][(h + c * 2) % 3] + "'/>";
    }
    s += den + L.star(cx, day - 6 * ch - 9, 11, "#ffd45c");
    s += "<path d='M268 280v-44h32v44z' fill='#e8eef0'/><path d='M278 236v-13h11v13z' fill='#c8323c'/><path d='M265 236h38v-4h-38z' fill='#c4d0d5'/>";
    for (var k = 0; k < 3; k++) s += L.win(272 + k * 9, 242, 6, 6, "#ffd27a", k + 3) + L.win(272 + k * 9, 256, 6, 6, "#ffd27a", k + 5);
    s += "<path d='M56 280h268l-24 30H78z' fill='#a8303a'/><path d='M56 280h268l-4 5H60z' fill='#14283a'/>";
    // sóng trước thân tàu
    s += "<path d='M0 302q24-8 48 0t48 0t48 0t48 0t48 0t48 0t48 0t48 0v58H0z' fill='#0e334a' opacity='.92'/>";
    s += "<path d='M0 318C58 300 96 336 162 322S272 298 380 316M0 340C74 322 118 356 196 342S300 326 380 342' fill='none' stroke='#7fd1c0' stroke-opacity='.3' stroke-width='1.1'/>";
    // hai phao luồng phía trước
    s += "<path d='M36 330h18v-24H36z' fill='#d8343c'/><path d='M36 316h18v5H36z' fill='#fff'/><path d='M28 331h34' stroke='#7fd1c0' stroke-width='2' stroke-linecap='round'/>" + L.win(42, 298, 6, 7, "#ffe08a", 1);
    s += "<path d='M326 336l12-28 12 28z' fill='#2f9e6a'/><path d='M321 337h34' stroke='#7fd1c0' stroke-width='2' stroke-linecap='round'/>" + L.win(335, 300, 6, 7, "#ffe08a", 4);
    return L.pic("Tàu container xếp hàng thành hình cây thông vào cảng đêm Giáng sinh, bên ngọn hải đăng", s);
  }

  // Tuyết hình hoa la bàn và bông tuyết.
  function tuyet(g, mau, i) {
    var k;
    if (i === 1) {
      g.lineWidth = 2.6; g.lineCap = "round"; g.beginPath();
      for (k = 0; k < 3; k++) { var a = k * Math.PI / 3; g.moveTo(-Math.cos(a) * 15, -Math.sin(a) * 15); g.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); }
      g.stroke(); return;
    }
    g.beginPath();
    for (k = 0; k < 8; k++) { var b = k * Math.PI / 4 - Math.PI / 2, R = k % 2 ? 4.5 : i === 2 && k % 4 ? 11 : 18; g.lineTo(Math.cos(b) * R, Math.sin(b) * R); }
    g.closePath(); g.fill();
  }

  // Màu phao và ghim theo từng dịp. Cảnh trên thiệp của năm dịp còn lại đang dùng hình chung.
  var mau = { noel: ["#d8343c", "#2f9e6a"], tet: ["#d8232f", "#e9a93a"], "8-3": ["#d94c66", "#f18da0"], "2-9": ["#da251d", "#e9a92a"], "trung-thu": ["#e2433b", "#e99a2e"], "20-11": ["#c8742a", "#d9a21f"] };
  var bo = {};
  Object.keys(mau).forEach(function (id) { bo[id] = { garland: phao(mau[id][0], mau[id][1]), orn: ghim(mau[id][0], id === "noel") }; });

  var noel = bo.noel;
  noel.scene = canhNoel;
  noel.fall = { draw: tuyet, size: [9, 15], spin: 0.7 };
  noel.colors = ["#5b9bbd", "#4d8fb5", "#6fb8a8"];
  noel.card = ["#0e2638", "#c4dde2"];
  noel.nutMau = ["#8ed8c8", "#0b2231"];
  noel.nut = ["Cho tuyết rơi", "Let it snow"];
  noel.vi = { h: "Giáng sinh an lành", p: "Chúc anh chị mùa lễ ấm áp, tàu về bến bình an." };
  noel.en = { h: "Merry Christmas", p: "A warm holiday to you, and safe passage to every vessel." };
  return bo;
};
