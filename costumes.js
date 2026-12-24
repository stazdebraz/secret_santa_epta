// Гардероб деда. Каждый костюм — слои SVG поверх обычного Санты:
// back — за спиной, body — на теле, face — на лице, hat — вместо колпака, front — перед бородой.
// Свой костюм: добавьте его сюда и впишите costume: "имя" в шутку в jokes.js.
const COSTUMES = (() => {
  const T = "M318 700 V520 Q318 425 420 415 H580 Q682 425 682 520 V700Z"; // силуэт туловища
  const body = (fill) => `<path d="${T}" fill="${fill}"/>`;
  const clip = (inside) => `<g clip-path="url(#torso)">${inside}</g>`;
  const stripes = (color, step = 44, w = 20) => clip([...Array(8).keys()].map((i) => `<rect x="300" y="${425 + i * step}" width="400" height="${w}" fill="${color}"/>`).join(""));
  const dots = (list, r, fill) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join("");
  const lapels = (dark) => `<path d="M430 414 L500 640 L570 414Z" fill="#fff"/><path d="M430 414 L500 640 L390 540Z M570 414 L500 640 L610 540Z" fill="${dark}"/>`;
  const shades = `<path d="M410 276 H590" stroke="#111" stroke-width="8"/><path d="M416 272 H490 V292 Q486 318 453 318 Q420 318 416 292Z M510 272 H584 V292 Q580 318 547 318 Q514 318 510 292Z" fill="#111"/><path d="M430 282 L446 282 M524 282 L540 282" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
  const nose = (r) => `<circle cx="500" cy="322" r="${r}" fill="#ff2b1c"/><circle cx="${500 - r / 3}" cy="${322 - r / 3}" r="${r / 4}" fill="#fff"/>`;
  const ears = (outer, inner) => `<g fill="${outer}"><circle cx="420" cy="196" r="40"/><circle cx="580" cy="196" r="40"/><path d="M395 262 Q400 160 500 160 Q600 160 605 262 Q500 220 395 262Z"/></g><g fill="${inner}"><circle cx="420" cy="196" r="20"/><circle cx="580" cy="196" r="20"/></g>`;

  return {
    santa: {},
    // ---- мемы ----
    reindeer: {
      body: body("#8a5a34") + '<ellipse cx="500" cy="620" rx="105" ry="120" fill="#d8b48a"/>',
      face: nose(27),
      hat: '<g fill="none" stroke="#5b3a1f" stroke-width="17" stroke-linecap="round"><path d="M440 220 Q415 150 375 85 M420 160 Q375 160 345 130 M400 122 Q400 85 415 62"/><path d="M560 220 Q585 150 625 85 M580 160 Q625 160 655 130 M600 122 Q600 85 585 62"/></g><path d="M397 262 Q402 170 500 170 Q598 170 603 262 Q500 222 397 262Z" fill="#8a5a34"/><path d="M400 232 Q345 205 330 240 Q360 268 402 256Z M600 232 Q655 205 670 240 Q640 268 598 256Z" fill="#8a5a34"/>',
    },
    cat: {
      body: body("#e58a3c") + stripes("#b9621d", 60, 16) + '<path d="M320 520 Q500 620 682 500 M318 640 Q500 720 682 610" fill="none" stroke="#2f9d57" stroke-width="22" stroke-dasharray="6 7"/>' + dots([[380, 552], [470, 577], [590, 556], [420, 680], [560, 676]], 13, "#d9352b"),
      face: '<path d="M484 312 H516 L500 332Z" fill="#e0567a"/><g stroke="#0b2e33" stroke-width="5" stroke-linecap="round"><path d="M425 318 L340 300 M425 332 L336 334 M575 318 L660 300 M575 332 L664 334"/></g>',
      hat: '<path d="M396 262 L388 130 L462 186 Q500 176 538 186 L612 130 L604 262 Q500 222 396 262Z" fill="#e58a3c"/><path d="M405 200 L402 158 L436 186Z M595 200 L598 158 L564 186Z" fill="#f6b7c1"/><path d="M500 184 V214 M474 188 V212 M526 188 V212" stroke="#b9621d" stroke-width="8" stroke-linecap="round"/>',
    },
    socks: {
      body: body("#2f7f6d") + clip('<path d="M310 520 l26 -26 26 26 26 -26 26 26 26 -26 26 26 26 -26 26 26 26 -26 26 26 26 -26 26 26 26 -26 26 26" fill="none" stroke="#f7f7f2" stroke-width="13"/><path d="M310 600 H690" stroke="#d9352b" stroke-width="30"/><path d="M310 650 H690" stroke="#f7c437" stroke-width="14"/>'),
      hat: '<path d="M398 244 V130 Q398 66 470 62 L625 40 Q676 38 674 82 Q670 116 630 120 L602 128 V244Z" fill="#d9352b"/><path d="M398 184 H602 V212 H398Z M398 136 Q398 128 402 122 H602 V150 H398Z" fill="#f7f7f2"/><path d="M628 39 Q678 38 674 82 Q671 108 646 116Z" fill="#f7c437"/><rect x="386" y="222" width="228" height="38" rx="14" fill="#f7c437"/>',
    },
    lamp: {
      face: '<g fill="#ff6f61" opacity=".6"><circle cx="432" cy="322" r="22"/><circle cx="568" cy="322" r="22"/></g><circle cx="500" cy="322" r="23" fill="#e8402f"/>',
      hat: '<path d="M440 60 H560 L625 238 H375Z" fill="#f7c437"/><path d="M470 60 L450 238 M530 60 L550 238" stroke="#d99a1c" stroke-width="6"/><path d="M375 238 H625" stroke="#d9352b" stroke-width="12"/><path d="M382 246 v20 M406 246 v20 M430 246 v20 M454 246 v20 M478 246 v20 M502 246 v20 M526 246 v20 M550 246 v20 M574 246 v20 M598 246 v20 M620 246 v20" stroke="#d9352b" stroke-width="6" stroke-linecap="round"/>',
      front: '<g transform="rotate(12 640 610)"><path d="M610 540 H672 L662 610 Q641 632 620 610Z" fill="#dff1ef" opacity=".9"/><path d="M614 566 H668 L662 610 Q641 632 620 610Z" fill="#f7c437"/><path d="M641 624 V680 M616 682 H666" stroke="#dff1ef" stroke-width="8"/></g>',
      noTie: true,
    },
    barrel: {
      body: body("#f2b591") + '<path d="M392 430 L372 560 M608 430 L628 560" stroke="#5b3a1f" stroke-width="18"/><path d="M330 545 H670 Q700 625 680 700 H320 Q300 625 330 545Z" fill="#a8681f"/><path d="M412 545 V700 M500 545 V700 M588 545 V700" stroke="#74451a" stroke-width="6"/><path d="M322 580 H678 M314 662 H686" stroke="#59666b" stroke-width="16"/>',
      hat: '<path d="M412 232 Q420 110 530 92 Q610 96 640 190 Q600 168 578 176 Q592 205 590 232Z" fill="#8d7b6a"/><path d="M455 140 h46 v42 h-46z" fill="#b98f55" stroke="#5b3a1f" stroke-width="4" stroke-dasharray="7 5"/><rect x="392" y="214" width="216" height="40" rx="20" fill="#cfc8bb"/>',
      noTie: true,
    },
    bear: {
      body: body("#6b4226"),
      hat: ears("#6b4226", "#c99a6b"),
      front: '<g><path d="M392 570 H608 V676 Q500 712 392 676Z" fill="#d9352b"/><path d="M392 590 L436 680 L480 592 L524 692 L566 592 L608 676" fill="none" stroke="#f7c437" stroke-width="7"/><ellipse cx="500" cy="570" rx="108" ry="28" fill="#f7f7f2" stroke="#e0a23b" stroke-width="8"/><path d="M400 500 L476 566 M600 500 L524 566" stroke="#e0a23b" stroke-width="11" stroke-linecap="round"/><circle cx="478" cy="566" r="13" fill="#e0a23b"/><circle cx="522" cy="566" r="13" fill="#e0a23b"/></g>',
    },
    postcard: {
      body: body("#ff8fb8") + '<g fill="#fff">' + [[375, 560], [500, 600], [622, 560], [420, 665], [575, 668]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0 20 C-34 -4 -22 -28 0 -12 C22 -28 34 -4 0 20Z"/>`).join("") + "</g>",
      face: '<path d="M480 288 H520" stroke="#d6246e" stroke-width="8"/><g fill="#ff3d8b" stroke="#d6246e" stroke-width="5"><path d="M452 324 C404 292 422 256 452 276 C482 256 500 292 452 324Z"/><path d="M548 324 C500 292 518 256 548 276 C578 256 596 292 548 324Z"/></g>',
      hat: '<path d="M405 240 Q420 170 500 165 Q580 170 595 240Z" fill="#dfe9e4"/><path d="M395 245 Q500 175 605 245" fill="none" stroke="#2f9d57" stroke-width="20"/>' + [[402, 236, "#d9352b"], [446, 207, "#ffd23f"], [500, 196, "#ff3d8b"], [554, 207, "#8f5bd6"], [598, 236, "#d9352b"]].map(([x, y, c]) => dots([[x - 15, y], [x + 15, y], [x, y - 15], [x, y + 15]], 14, c) + dots([[x, y]], 10, "#fff")).join(""),
    },
    mandarin: {
      body: '<ellipse cx="500" cy="585" rx="215" ry="172" fill="#f28c1b"/>' + dots([[360, 560], [400, 650], [610, 540], [640, 640], [470, 690], [560, 660]], 6, "#c96a0a"),
      face: dots([[425, 265], [440, 325], [575, 262], [566, 326], [500, 268], [418, 300], [584, 300], [478, 350]], 9, "#e0392b"),
      hat: '<path d="M394 262 Q396 158 500 154 Q604 158 606 262 Q500 224 394 262Z" fill="#f28c1b"/><path d="M500 158 V118" stroke="#5b3a1f" stroke-width="12" stroke-linecap="round"/><path d="M504 128 Q560 60 640 96 Q590 156 504 128Z" fill="#2f9d57"/>',
      noTie: true,
    },
    gym: {
      body: body("#f2b591") + '<path d="M392 418 Q380 500 350 540 V700 H650 V540 Q620 500 608 418 H570 Q560 520 500 530 Q440 520 430 418Z" fill="#2f6fd0"/><text x="500" y="652" font-size="66" font-weight="900" text-anchor="middle" fill="#fff" font-family="Impact, sans-serif">ЗАЛ</text>',
      face: '<g fill="#7cc7ee"><path d="M418 262 q-12 20 0 28 q12 -8 0 -28Z M586 300 q-12 20 0 28 q12 -8 0 -28Z"/></g>',
      hat: '<path d="M408 236 Q420 172 500 168 Q580 172 592 236Z" fill="#f7f7f2"/><rect x="396" y="216" width="208" height="36" rx="12" fill="#d9352b"/><path d="M398 234 H602" stroke="#fff" stroke-width="7"/>',
      front: '<g transform="rotate(-14 500 640)" fill="#25343a"><rect x="350" y="586" width="300" height="14" fill="#9fb0b5"/><rect x="330" y="546" width="30" height="94" rx="8"/><rect x="362" y="560" width="20" height="66" rx="6"/><rect x="640" y="546" width="30" height="94" rx="8"/><rect x="618" y="560" width="20" height="66" rx="6"/></g>',
      noTie: true,
    },
    granny: {
      body: body("#7b4fa3") + dots([[350, 540], [370, 640], [650, 540], [632, 640]], 13, "#f7c437") + '<path d="M410 540 H590 L625 700 H375Z" fill="#fff"/><path d="M450 612 H550 V662 H450Z" fill="none" stroke="#d9352b" stroke-width="6"/>',
      face: '<g fill="#fff" fill-opacity=".35" stroke="#25343a" stroke-width="7"><circle cx="458" cy="290" r="33"/><circle cx="542" cy="290" r="33"/><path d="M491 288 H509"/></g>',
      hat: '<path d="M380 420 Q350 130 500 126 Q650 130 620 420 Q604 330 594 262 Q500 190 406 262 Q396 330 380 420Z" fill="#d9352b"/>' + dots([[420, 220], [462, 170], [520, 160], [572, 192], [600, 260], [398, 300], [606, 340]], 10, "#f7f7f2"),
      front: '<path d="M500 494 L440 470 L452 530Z M500 494 L560 470 L548 530Z" fill="#d9352b"/><circle cx="500" cy="496" r="13" fill="#a3231d"/>',
      noTie: true,
    },
    salute: {
      body: body("#f7f7f2") + stripes("#1f4e8c", 40, 17),
      face: '<g fill="#25343a" opacity=".55"><ellipse cx="436" cy="318" rx="26" ry="17"/><ellipse cx="566" cy="268" rx="24" ry="15"/><ellipse cx="520" cy="352" rx="30" ry="13"/></g>',
      hat: '<path d="M398 240 Q396 118 500 114 Q604 118 602 240Z" fill="#4a5a3a"/><rect x="384" y="184" width="232" height="66" rx="26" fill="#6b4b32"/><path d="M392 226 Q350 260 366 352 Q398 352 408 262Z M608 226 Q650 260 634 352 Q602 352 592 262Z" fill="#6b4b32"/><path d="M500 194 l8 17 18 2 -13 13 3 18 -16 -9 -16 9 3 -18 -13 -13 18 -2Z" fill="#d9352b"/><path d="M560 118 q22 -34 4 -58 M590 134 q26 -26 14 -52" stroke="#aab5b3" stroke-width="9" fill="none" stroke-linecap="round"/>',
      front: '<g transform="rotate(16 640 600)"><path d="M612 540 L640 490 L668 540Z" fill="#f7c437"/><rect x="616" y="540" width="48" height="110" fill="#d9352b"/><path d="M616 570 H664 M616 606 H664" stroke="#fff" stroke-width="9"/><path d="M640 650 V712" stroke="#a8681f" stroke-width="8"/></g>',
      noTie: true,
    },
    frog: {
      body: body("#4f9d3a") + '<ellipse cx="500" cy="620" rx="110" ry="118" fill="#b9dd8f"/>',
      hat: '<path d="M388 300 Q380 158 500 154 Q620 158 612 300 Q596 236 500 230 Q404 236 388 300Z" fill="#4f9d3a"/><g fill="#4f9d3a"><circle cx="436" cy="156" r="42"/><circle cx="564" cy="156" r="42"/></g><g fill="#fff"><circle cx="436" cy="154" r="27"/><circle cx="564" cy="154" r="27"/></g><g fill="#111"><circle cx="436" cy="162" r="13"/><circle cx="564" cy="162" r="13"/></g>',
      front: '<path d="M432 586 H548 Q548 676 490 676 Q432 676 432 586Z" fill="#f7f7f2"/><path d="M548 604 Q592 604 582 636 Q570 656 538 648" fill="none" stroke="#f7f7f2" stroke-width="11"/><ellipse cx="490" cy="588" rx="58" ry="11" fill="#a8581f"/><path d="M470 566 q-14 -20 0 -38 M508 566 q-14 -20 0 -38" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>',
      noTie: true,
    },
    dog: {
      body: body("#e0a050") + '<ellipse cx="500" cy="620" rx="112" ry="118" fill="#f8ead2"/><path d="M400 520 Q500 575 600 520" fill="none" stroke="#d9352b" stroke-width="22"/><circle cx="500" cy="560" r="21" fill="#f7c437"/>',
      face: '<ellipse cx="500" cy="318" rx="25" ry="18" fill="#25201c"/><path d="M485 384 h30 v26 q-15 20 -30 0Z" fill="#ff7f8f"/>',
      hat: '<path d="M396 262 L392 120 L456 178 Q500 168 544 178 L608 120 L604 262 Q500 218 396 262Z" fill="#e0a050"/><path d="M408 202 L406 150 L438 184Z M592 202 L594 150 L562 184Z" fill="#8a5a2c"/><ellipse cx="462" cy="232" rx="15" ry="9" fill="#f8ead2"/><ellipse cx="538" cy="232" rx="15" ry="9" fill="#f8ead2"/>',
      noTie: true,
    },
    wizard: {
      body: body("#3d3a9c") + '<g fill="#f7c437">' + [[370, 520], [450, 610], [380, 670], [570, 570], [630, 500], [620, 660], [510, 680]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0 -17 L5 -5 L17 0 L5 5 L0 17 L-5 5 L-17 0 L-5 -5Z"/>`).join("") + "</g>",
      hat: '<path d="M412 232 L486 84 Q520 30 590 58 Q548 78 556 118 L590 232Z" fill="#3d3a9c"/><path d="M340 240 Q500 178 660 240 Q500 278 340 240Z" fill="#2c2a78"/><g fill="#f7c437"><path transform="translate(480 180)" d="M0 -17 L5 -5 L17 0 L5 5 L0 17 L-5 5 L-17 0 L-5 -5Z"/><path transform="translate(530 130)" d="M0 -13 L4 -4 L13 0 L4 4 L0 13 L-4 4 L-13 0 L-4 -4Z"/></g>',
      front: '<g transform="rotate(24 640 600)"><rect x="632" y="540" width="15" height="150" rx="5" fill="#5b3a1f"/><path transform="translate(640 520)" d="M0 -38 L10 -10 L38 0 L10 10 L0 38 L-10 10 L-38 0 L-10 -10Z" fill="#ffe27a"/></g>',
      noTie: true,
    },
    patsan: {
      body: body("#1b2230") + '<path d="M500 470 V700" stroke="#f7f7f2" stroke-width="6"/><g stroke="#f7f7f2" stroke-width="7" fill="none"><path d="M340 505 V700 M356 492 V700 M372 482 V700"/><path d="M660 505 V700 M644 492 V700 M628 482 V700"/></g><path d="M432 478 Q500 610 568 478" fill="none" stroke="#f7c437" stroke-width="13" stroke-dasharray="15 6"/><circle cx="500" cy="556" r="21" fill="#f7c437"/>',
      hat: '<path d="M398 232 Q392 150 500 142 Q608 150 602 232Z" fill="#3b3f4a"/><path d="M384 238 Q500 196 616 238 Q560 262 500 260 Q440 262 384 238Z" fill="#25282f"/><circle cx="500" cy="145" r="9" fill="#25282f"/>',
      noTie: true,
    },
    // ---- вопросы и сценарии ----
    showman: {
      body: body("#1b2230") + lapels("#0d121c"),
      hat: '<rect x="418" y="70" width="164" height="162" rx="10" fill="#1b2230"/><rect x="418" y="182" width="164" height="30" fill="#d9352b"/><rect x="366" y="222" width="268" height="24" rx="12" fill="#1b2230"/>',
      front: '<g transform="rotate(-24 610 600)"><rect x="596" y="560" width="28" height="120" rx="10" fill="#25343a"/><circle cx="610" cy="540" r="33" fill="#9fb0b5"/><path d="M580 528 H640 M578 546 H642 M600 510 V570 M620 510 V570" stroke="#59666b" stroke-width="4"/></g>',
    },
    poet: {
      body: body("#2b3b30") + '<path d="M440 440 Q500 480 560 440 L545 560 Q500 610 455 560Z" fill="#fff"/><path d="M462 480 q38 26 76 0 M458 520 q42 26 84 0" fill="none" stroke="#cfd8d3" stroke-width="6"/>',
      hat: `<g fill="#2a1c14">${[[404, 250, 26], [398, 292, 22], [398, 330, 18], [412, 212, 32], [448, 182, 36], [500, 170, 40], [552, 182, 36], [588, 212, 32], [596, 250, 26], [602, 292, 22], [602, 330, 18]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}<path d="M405 236 Q500 218 595 236 L590 180 H410Z"/></g>`,
      front: '<path d="M590 690 Q600 570 688 500 Q700 600 612 660Z" fill="#fff" stroke="#cfd8d3" stroke-width="4"/><path d="M584 704 Q620 600 676 520" stroke="#8fa39d" stroke-width="5" fill="none"/>',
      noTie: true,
    },
    cop: {
      body: body("#23456e") + '<path d="M465 420 H535 L500 470Z" fill="#dfe9f5"/><path d="M500 470 L522 620 L500 650 L478 620Z" fill="#0f2038"/><path d="M334 470 L402 438 M666 470 L598 438" stroke="#f7c437" stroke-width="16"/><path d="M600 540 l10 21 23 3 -17 16 4 23 -20 -11 -20 11 4 -23 -17 -16 23 -3Z" fill="#f7c437"/>',
      hat: '<path d="M380 172 Q500 96 620 172 L600 224 H400Z" fill="#23456e"/><rect x="400" y="206" width="200" height="30" fill="#d9352b"/><path d="M396 236 H604 Q500 288 396 236Z" fill="#111"/><circle cx="500" cy="180" r="19" fill="#f7c437"/>',
      front: '<g transform="rotate(20 380 620)"><rect x="366" y="540" width="24" height="170" rx="12" fill="#fff"/><path d="M366 580 H390 M366 630 H390 M366 680 H390" stroke="#111" stroke-width="22"/></g>',
      noTie: true,
    },
    clown: {
      body: body("#f7c437") + dots([[370, 520], [440, 610], [360, 660], [560, 600], [640, 530], [630, 660], [500, 680]], 24, "#2f8fd0"),
      face: nose(33) + '<path d="M458 252 V320 M542 252 V320" stroke="#2f8fd0" stroke-width="8" opacity=".7"/>',
      hat: [[396, 268, "#e0392b"], [384, 222, "#f28c1b"], [410, 176, "#f7c437"], [458, 150, "#2f9d57"], [542, 150, "#2f8fd0"], [590, 176, "#8f5bd6"], [616, 222, "#e0392b"], [604, 268, "#f28c1b"], [500, 140, "#e0567a"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="39" fill="${c}"/>`).join("") + '<path d="M412 250 Q425 205 500 203 Q575 205 588 250 Q500 226 412 250Z" fill="#f2b591"/>',
      front: '<g fill="#fff" stroke="#e0392b" stroke-width="6">' + [400, 440, 480, 520, 560, 600].map((x) => `<circle cx="${x}" cy="478" r="25"/>`).join("") + "</g>",
      noTie: true,
    },
    king: {
      back: '<path d="M330 420 Q240 560 250 700 H750 Q760 560 670 420Z" fill="#a3231d"/>',
      body: body("#c22f27") + '<path d="M380 418 L470 700 H410 L322 480Z M620 418 L530 700 H590 L678 480Z" fill="#fff"/>' + dots([[372, 480], [398, 560], [426, 640], [628, 480], [602, 560], [574, 640]], 8, "#111"),
      hat: '<path d="M396 236 L380 110 L444 170 L500 80 L556 170 L620 110 L604 236Z" fill="#f7c437" stroke="#d99a1c" stroke-width="6"/><rect x="394" y="214" width="212" height="34" rx="8" fill="#e0a23b"/>' + dots([[380, 106], [500, 76], [620, 106]], 14, "#fff") + dots([[440, 231], [560, 231]], 10, "#2f8fd0") + dots([[500, 231]], 12, "#d9352b"),
      front: '<circle cx="500" cy="560" r="36" fill="#f7c437" stroke="#d99a1c" stroke-width="6"/><text x="500" y="576" font-size="46" font-weight="900" text-anchor="middle" fill="#a3231d">3</text>',
    },
    thief: {
      body: body("#f7f7f2") + stripes("#1b2230", 48, 24),
      face: '<path d="M402 262 Q500 246 598 262 V306 Q548 322 500 300 Q452 322 402 306Z" fill="#111"/><g fill="#fff"><ellipse cx="458" cy="287" rx="18" ry="13"/><ellipse cx="542" cy="287" rx="18" ry="13"/></g><g fill="#111"><circle cx="463" cy="287" r="7"/><circle cx="547" cy="287" r="7"/></g>',
      hat: '<path d="M400 232 Q400 122 500 118 Q600 122 600 232Z" fill="#1b2230"/><rect x="392" y="212" width="216" height="38" rx="14" fill="#33405a"/>',
      noTie: true,
    },
    rapper: {
      body: body("#6a35b5") + '<path d="M420 418 Q500 520 580 418 L600 470 Q500 580 400 470Z" fill="#4c2389"/>',
      face: shades,
      hat: '<path d="M400 236 Q400 128 500 124 Q600 128 600 236Z" fill="#d9352b"/><path d="M560 212 H706 Q704 244 560 246Z" fill="#a3231d"/><rect x="398" y="212" width="204" height="30" fill="#a3231d"/><text x="484" y="200" font-size="54" font-weight="900" text-anchor="middle" fill="#f7c437">ДМ</text>',
      front: '<path d="M415 450 Q500 660 585 450" fill="none" stroke="#f7c437" stroke-width="13" stroke-dasharray="16 5"/><circle cx="500" cy="600" r="42" fill="#f7c437"/><text x="500" y="624" font-size="68" font-weight="900" text-anchor="middle" fill="#7a5200">$</text>',
      noTie: true,
    },
    tree: {
      back: '<path d="M500 380 L250 700 H750Z" fill="#1f6b3b"/>',
      body: '<path d="M500 390 L330 540 H380 L280 700 H720 L620 540 H670Z" fill="#2f9d57"/>' + dots([[420, 530], [560, 560], [380, 640], [500, 640], [620, 650]], 17, "#d9352b") + dots([[480, 570], [600, 610], [440, 680], [560, 690]], 13, "#f7c437"),
      hat: '<path d="M500 60 L380 250 Q500 214 620 250Z" fill="#2f9d57"/><path d="M500 14 l14 30 33 4 -24 23 6 33 -29 -16 -29 16 6 -33 -24 -23 33 -4Z" fill="#f7c437"/>' + dots([[460, 180], [540, 196], [500, 138]], 12, "#d9352b"),
      noTie: true,
    },
    professor: {
      body: body("#6b3f2a") + lapels("#4d2b1b") + '<path d="M500 470 L520 610 L500 636 L480 610Z" fill="#2f7f6d"/>',
      face: '<g fill="#fff" fill-opacity=".35" stroke="#25343a" stroke-width="8"><rect x="420" y="262" width="68" height="54" rx="14"/><rect x="512" y="262" width="68" height="54" rx="14"/><path d="M488 284 H512"/></g>',
      hat: '<path d="M410 176 H590 V240 Q500 262 410 240Z" fill="#1b2230"/><path d="M500 104 L668 164 L500 224 L332 164Z" fill="#2b3550"/><path d="M500 164 L632 184 V256" fill="none" stroke="#f7c437" stroke-width="7"/><path d="M620 250 H644 L650 296 H614Z" fill="#f7c437"/>',
      front: '<g transform="rotate(-16 390 620)"><rect x="336" y="560" width="112" height="136" rx="6" fill="#d9352b"/><rect x="336" y="560" width="17" height="136" fill="#a3231d"/><text x="402" y="654" font-size="74" font-weight="900" text-anchor="middle" fill="#fff">?</text></g>',
      noTie: true,
    },
    finale: { face: shades },
  };
})();

const Wardrobe = (() => {
  const NS = "http://www.w3.org/2000/svg";
  // Наряд по заданию: свой у шутки или общий для категории.
  const BY_KIND = { meme: "clown", hard: "thief", steal: "thief", finale: "finale" };
  const pick = (kind, item) => item?.costume || BY_KIND[kind] || "santa";

  function dress(santa, id) {
    const look = COSTUMES[id] || COSTUMES.santa;
    santa.querySelectorAll(".costume").forEach((g) => g.remove());
    const layer = (name) => {
      const slot = santa.querySelector(`[data-slot="${name}"]`);
      if (!look[name]) return;
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "costume");
      g.innerHTML = look[name];
      slot.append(g);
    };
    ["back", "body", "face", "hat", "front"].forEach(layer);
    santa.querySelector('[data-part="hat"]').style.display = look.hat ? "none" : "";
    santa.querySelector('[data-part="vest"]').style.display = look.body ? "none" : "";
    santa.querySelector('[data-part="tie"]').style.display = look.noTie ? "none" : "";
  }
  // Второй Санта для окна рулетки: тот же рисунок, но без id.
  function clone(santa, target) {
    const copy = santa.cloneNode(true);
    copy.removeAttribute("id");
    copy.querySelectorAll("[id]").forEach((el) => {
      el.dataset.id = el.id;
      el.removeAttribute("id");
    });
    target.replaceChildren(copy);
    return copy;
  }
  // Как дед двигается в костюме: [тело, голова] — имена и длительности анимаций из party.css.
  const MOVES = {
    santa: ["sway 4s", "tilt 3.1s"], reindeer: ["stomp 1.6s", "wag 1.1s"], cat: ["sway 2.6s", "tilt 1.7s"],
    socks: ["breathe 4s", "mope 4s"], lamp: ["dance 1.4s", "tilt 2.3s"], barrel: ["itch 2.4s", "mope 3s"],
    bear: ["stomp 1.2s", "nod 1.2s"], mandarin: ["itch 2.4s", "wag 2.4s"], granny: ["breathe 2.4s", "nod 1.3s"],
    salute: ["quiver 2s", "wag 2s"], frog: ["hop 1.3s", "nod 1.3s"], wizard: ["float 3s", "tilt 3.6s"],
    patsan: ["breathe 2s", "nod .9s"], showman: ["sway 1.6s", "tilt 1.6s"], poet: ["sway 5s", "drama 5s"],
    cop: ["breathe 3s", "look 3.4s"], clown: ["squash 1s", "tilt 1.4s"], king: ["breathe 3.6s", "drama 4.4s"],
    thief: ["sneak 3s", "look 2.2s"], rapper: ["squash .9s", "nod .45s"], tree: ["quiver 4s", "look 6s"],
    professor: ["itch 1.3s", "wag .8s"], finale: ["dance 1.1s", "tilt .8s"],
  };
  function move(santa, name) {
    const [whole, head] = MOVES[name] || MOVES.santa;
    santa.style.animation = `${whole} ease-in-out infinite`;
    const top = santa.querySelector("[data-id='head']");
    if (top) top.style.animation = `${head} ease-in-out infinite`;
  }
  // Костюмы с готовыми картинками: santa/имя.webp и santa/имя-open.webp (тот же кадр, рот открыт).
  // Для остальных костюмов показываем рисунок из COSTUMES.
  const PAINTED = new Set(["santa", "patsan", "granny", "cat", "cop", "king", "professor", "poet", "clown", "barrel", "thief", "lamp",
    "bear", "reindeer", "mandarin", "salute", "showman", "socks", "frog", "rapper", "wizard", "tree", "finale"]);
  const files = (name) => [`santa/${name}.webp`, `santa/${name}-open.webp`];
  const loaded = [];
  // Дед для окна хода: возвращает функцию «надеть костюм».
  function portrait(source, target) {
    const drawn = clone(source, target);
    const painted = document.createElementNS(NS, "g");
    painted.innerHTML = '<image/><image class="mouth-open"/>';
    // Низ картинки уходит за край окна, чтобы при наклоне не было видно обреза.
    for (const img of painted.children) for (const [k, v] of Object.entries({ x: 228, y: 5, width: 544, height: 725 })) img.setAttribute(k, v);
    target.append(painted);
    // Грузим заранее, чтобы дед не появлялся с задержкой.
    for (const name of PAINTED) for (const src of files(name)) { const img = new Image(); img.src = src; loaded.push(img); }
    return (name) => {
      const has = PAINTED.has(name);
      drawn.style.display = has ? "none" : "";
      painted.style.display = has ? "" : "none";
      if (has) files(name).forEach((src, i) => painted.children[i].setAttribute("href", src));
      else dress(drawn, name);
      move(has ? painted : drawn, name);
    };
  }

  // Дед за стойкой: голова с картинки (santa/head-*.webp), а туловище и рукава нарисованы здесь,
  // потому что руки с банками двигает scene.js.
  const LINE = 'stroke="#0d0a0b" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"';
  const COAT = "M290 700 Q286 540 312 486 Q336 446 420 428 H580 Q664 446 688 486 Q714 540 710 700Z";
  const COLLAR = "M366 470 Q344 440 374 424 Q500 380 626 424 Q656 440 634 470 Q640 500 604 508 Q590 536 552 540 H448 Q410 536 396 508 Q360 500 366 470Z";
  const coat = (fill, inside, over = "") => `<clipPath id="coat"><path d="${COAT}"/></clipPath><path d="${COAT}" fill="${fill}"/><g clip-path="url(#coat)">${inside}</g><path d="${COAT}" fill="none" ${LINE}/>${over}`;
  const shade = '<path d="M280 720 V480 Q330 560 350 720Z M720 720 V480 Q670 560 650 720Z" fill="#000" opacity=".28"/>';
  const fur = `<path d="${COLLAR}" fill="#f8efe6" ${LINE}/><path d="M396 502 Q500 556 604 502 Q590 530 552 536 H448 Q410 530 396 502Z" fill="#c9bfc0"/>`;
  const HOSTS = {
    santa: { x: 248, y: 110, sleeve: "#c50514", cuff: "#f8efe6",
      body: coat("#c50514", `${shade}<path d="M462 480 H538 Q530 560 540 700 H460 Q470 560 462 480Z" fill="#f8efe6" ${LINE}/>`, fur) },
    thief: { x: 221, y: 101, sleeve: "#2c282a", cuff: "#f3ece6",
      body: coat("#f3ece6", `${[455, 529, 603].map((y) => `<path d="M270 ${y} Q500 ${y + 40} 730 ${y} V${y + 36} Q500 ${y + 76} 270 ${y + 36}Z" fill="#2c282a"/>`).join("")}${shade}`) },
    finale: { x: 252, y: 101, sleeve: "#d80a16", cuff: "#fff",
      body: coat("#d80a16", `${shade}<path d="M420 420 L500 720 L580 420Z" fill="#fff" ${LINE}/><g fill="#ffcf1f" ${LINE}><path d="M420 430 L380 540 L424 560 L400 700 H486Z"/><path d="M580 430 L620 540 L576 560 L600 700 H514Z"/></g>`,
        `${fur}<g fill="#e3101c" ${LINE}><path d="M500 556 L428 522 Q418 556 428 592Z M500 556 L572 522 Q582 556 572 592Z"/><rect x="482" y="538" width="36" height="36" rx="10"/></g>`) },
  };
  function host(name) {
    const look = HOSTS[name] || HOSTS.santa, at = document.getElementById.bind(document);
    const file = `santa/head-${HOSTS[name] ? name : "santa"}`;
    at("host-body").innerHTML = look.body;
    [...at("host-head").querySelectorAll("image")].forEach((img, i) => {
      for (const [k, v] of Object.entries({ href: `${file}${i ? "-open" : ""}.webp`, x: look.x, y: look.y, width: 504, height: 448 })) img.setAttribute(k, v);
    });
    at("arms").style.setProperty("--sleeve", look.sleeve);
    at("arms").style.setProperty("--cuff", look.cuff);
  }
  for (const name in HOSTS) for (const end of ["", "-open"]) { const img = new Image(); img.src = `santa/head-${name}${end}.webp`; loaded.push(img); }
  return { dress, pick, portrait, host };
})();
