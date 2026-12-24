/*
 * Bộ trang trí riêng của WebGIS cảng biển: đường đồng mức lan ở góc, ghim vị trí hình cây thông, hải đồ.
 * Không treo dải ngang nào: góc dưới phải tự mờ sau một lúc để không che việc đang làm.
 * Đi cùng le-hoi.js (lịch bật tắt, né nút, thiệp); tệp này chỉ khai hình và chữ.
 */
window.LE_HOI_RIENG = function (L) {
  "use strict";
  var f = L.f;

  // Ghim vị trí hình cây thông, mũi ghim ở gốc tọa độ, cao khoảng 47.
  var THONG = "M0 -44L9 -31H5L13 -20H8L17 -8H4L0 0L-4 -8H-17L-8 -20H-13L-5 -31H-9Z";
  function cayGhim(mau) {
    return "<path d='" + THONG + "' fill='" + mau + "' stroke='#fff' stroke-width='1.4' stroke-linejoin='round'/><circle cy='-19' r='4.4' fill='#fff'/>" + L.star(0, -46, 5, "#ffc93c");
  }
  // Ghim tròn thường, dùng cho năm dịp còn lại.
  function ghimTron(mau) {
    return "<path d='M0 0C-6-10-16-18-16-29a16 16 0 0 1 32 0C16-18 6-10 0 0z' fill='" + mau + "' stroke='#fff' stroke-width='1.4'/><circle cy='-29' r='6.5' fill='#fff'/><circle cy='-29' r='2.6' fill='" + mau + "'/>";
  }

  function vatTreo(mau, thong) {
    return function () { return L.orna("<path d='M23 9v6' stroke='#b98a34' stroke-width='1.7'/><g transform='translate(23 " + (thong ? 56 : 55) + ")'>" + (thong ? cayGhim(mau) : ghimTron(mau)) + "</g>"); };
  }

  // Góc dưới phải: các đường đồng mức lan ra một lượt từ góc, rồi ghim rơi xuống cắm vào.
  // Ghim chừa sát góc cho vật treo mở thiệp (nó né sang phải khi góc trái vướng nút).
  function gocBanDo(mau1, mau2, thong) {
    return {
      kieu: "goc", vi: "duoi-phai", w: 215, h: 155, wNho: 140, giu: 15,
      svg: function () {
        var s = "<svg viewBox='0 0 250 180'>", r = L.rng(41), k, i;
        for (k = 4; k >= 0; k--) {
          var R = 48 + k * 38, d = "M250 " + f(180 - R * 0.76), truoc = null;
          for (i = 0; i <= 8; i++) {
            var a = i / 8 * Math.PI / 2, lech = i === 0 || i === 8 ? 1 : 0.88 + r() * 0.24;
            var p = [250 - Math.sin(a) * R * lech, 180 - Math.cos(a) * R * 0.76 * lech];
            if (truoc) d += "Q" + f(truoc[0]) + " " + f(truoc[1]) + " " + f((truoc[0] + p[0]) / 2) + " " + f((truoc[1] + p[1]) / 2);
            truoc = p;
          }
          d += "L" + f(truoc[0]) + " 180H250Z";
          s += "<path class='dm' style='animation-delay:" + k * 180 + "ms' d='" + d + "' fill='#3a9a9a' fill-opacity='.055' stroke='#2f7f9d' stroke-opacity='.6' stroke-width='1.2'/>";
        }
        [[160, 164, 1.15, mau1], [104, 173, 0.8, mau2], [214, 74, 0.72, mau2]].forEach(function (p, i) {
          var tre = 900 + i * 420;
          s += "<ellipse class='dm-vong' style='animation-delay:" + (tre + 620) + "ms' cx='" + p[0] + "' cy='" + p[1] + "' rx='" + f(13 * p[2]) + "' ry='" + f(4 * p[2]) + "' fill='none' stroke='" + p[3] + "' stroke-width='1.5'/>";
          s += "<g transform='translate(" + p[0] + " " + p[1] + ") scale(" + p[2] + ")'><g class='dm-ghim' style='animation-delay:" + tre + "ms'>" + (thong ? cayGhim(p[3]) : ghimTron(p[3])) + "</g></g>";
        });
        return s + "</svg>";
      }
    };
  }
  var CSS = ".dm{animation:dm-lan 1.5s cubic-bezier(.2,.7,.3,1) both;transform-origin:250px 180px}@keyframes dm-lan{from{opacity:0;transform:scale(.45)}}" +
    ".dm-ghim{animation:dm-roi .95s cubic-bezier(.45,0,.7,1) both}@keyframes dm-roi{0%{opacity:0;transform:translateY(-150px)}12%{opacity:1}62%{transform:translateY(0)}76%{transform:translateY(-9px)}88%,100%{transform:translateY(0)}}" +
    ".dm-vong{animation:dm-vong .9s ease-out both}@keyframes dm-vong{0%{opacity:0}20%{opacity:1}100%{opacity:.55}}";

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

  // Ghim rơi chậm, thưa: chỉ hai trong sáu "hạt" được vẽ.
  function ghimRoi(g, mau, i) {
    if (i > 1) return;
    g.translate(0, 18); g.scale(0.76, 0.76);
    g.lineWidth = 2; g.strokeStyle = "#fff"; g.lineJoin = "round";
    var t = new Path2D(THONG); g.stroke(t); g.fill(t);
    g.fillStyle = "#fff"; g.beginPath(); g.arc(0, -19, 4.4, 0, Math.PI * 2); g.fill();
  }

  // Màu ghim theo từng dịp. Cảnh trên thiệp và thứ rơi của năm dịp còn lại đang dùng hình chung.
  var mau = { noel: ["#d8343c", "#2f9e6a"], tet: ["#d8232f", "#e9a93a"], "8-3": ["#d94c66", "#f18da0"], "2-9": ["#da251d", "#e9a92a"], "trung-thu": ["#e2433b", "#e99a2e"], "20-11": ["#c8742a", "#d9a21f"] };
  var bo = {};
  Object.keys(mau).forEach(function (id) {
    var thong = id === "noel";
    bo[id] = { garland: false, lop: [gocBanDo(mau[id][0], mau[id][1], thong)], css: CSS, orn: vatTreo(mau[id][0], thong) };
  });

  var noel = bo.noel;
  noel.scene = canhNoel;
  noel.fall = { draw: ghimRoi, size: [17, 25], spin: 0 };
  noel.colors = ["#2f9e6a", "#d8343c", "#000", "#000", "#000", "#000"];
  noel.card = ["#0e2638", "#c4dde2"];
  noel.nutMau = ["#8ed8c8", "#0b2231"];
  noel.nut = ["Thả thêm ghim", "Drop more pins"];
  noel.vi = { h: "Giáng sinh an lành", p: "Chúc anh chị mùa lễ ấm áp, tàu về bến bình an." };
  noel.en = { h: "Merry Christmas", p: "A warm holiday to you, and safe passage to every vessel." };
  return bo;
};
