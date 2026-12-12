/* What PartsPal knows about parts that shop listings do not say clearly.
   CPU: [socket, sustained watts, built-in graphics score, game score, work score]. Watts are AMD's PPT or Intel's maximum turbo power.
   Scores are PartsPal's own rough rankings (an RTX 5050 = 100 for graphics). They are not FPS or benchmark results. */
const A4 = 'AM4', A5 = 'AM5', L17 = 'LGA1700', L18 = 'LGA1851';
export const CPU = {
  'Ryzen 3 3200G': [A4, 88, 10, 48, 38], 'Ryzen 5 3400G': [A4, 88, 12, 54, 48],
  'Ryzen 5 4500': [A4, 88, 0, 66, 70], 'Ryzen 5 5500': [A4, 88, 0, 78, 80], 'Ryzen 5 5600': [A4, 88, 0, 92, 86], 'Ryzen 5 5600X': [A4, 88, 0, 95, 88],
  'Ryzen 5 5600G': [A4, 88, 14, 80, 82], 'Ryzen 5 5600GT': [A4, 88, 14, 81, 83], 'Ryzen 5 5500GT': [A4, 88, 13, 77, 78], 'Ryzen 7 5700G': [A4, 88, 15, 84, 102],
  'Ryzen 7 5700X': [A4, 88, 0, 98, 110], 'Ryzen 7 5800X': [A4, 142, 0, 102, 114], 'Ryzen 7 5800XT': [A4, 142, 0, 103, 116], 'Ryzen 9 5900X': [A4, 142, 0, 106, 160], 'Ryzen 9 5950X': [A4, 142, 0, 108, 200],
  'Ryzen 7 5700X3D': [A4, 142, 0, 128, 104], 'Ryzen 7 5800X3D': [A4, 142, 0, 134, 110],
  'Ryzen 5 7500F': [A5, 88, 0, 118, 100], 'Ryzen 5 7600': [A5, 88, 6, 119, 101], 'Ryzen 5 7600X': [A5, 142, 6, 122, 106], 'Ryzen 5 8400F': [A5, 88, 0, 100, 96], 'Ryzen 5 8500G': [A5, 88, 17, 92, 84], 'Ryzen 5 8600G': [A5, 88, 28, 104, 100],
  'Ryzen 7 8700F': [A5, 88, 0, 106, 124], 'Ryzen 7 8700G': [A5, 88, 34, 108, 126], 'Ryzen 7 7700': [A5, 88, 6, 124, 132], 'Ryzen 7 7700X': [A5, 142, 6, 127, 138], 'Ryzen 7 7800X3D': [A5, 162, 6, 160, 128],
  'Ryzen 9 7900': [A5, 88, 6, 126, 176], 'Ryzen 9 7900X': [A5, 230, 6, 128, 194], 'Ryzen 9 7900X3D': [A5, 162, 6, 150, 184], 'Ryzen 9 7950X': [A5, 230, 6, 130, 250], 'Ryzen 9 7950X3D': [A5, 162, 6, 160, 244],
  'Ryzen 5 9500F': [A5, 88, 0, 124, 106], 'Ryzen 5 9600': [A5, 88, 6, 126, 108], 'Ryzen 5 9600X': [A5, 88, 6, 128, 110], 'Ryzen 7 9700X': [A5, 88, 6, 132, 142], 'Ryzen 7 9800X3D': [A5, 162, 6, 178, 150], 'Ryzen 7 9850X3D': [A5, 162, 6, 182, 153],
  'Ryzen 9 9900X': [A5, 162, 6, 134, 205], 'Ryzen 9 9900X3D': [A5, 162, 6, 170, 205], 'Ryzen 9 9950X': [A5, 230, 6, 136, 265], 'Ryzen 9 9950X3D': [A5, 230, 6, 180, 268],
  'Core i3-12100': [L17, 89, 6, 78, 60], 'Core i3-12100F': [L17, 89, 0, 78, 60], 'Core i3-13100F': [L17, 89, 0, 80, 63], 'Core i3-14100': [L17, 110, 6, 83, 66], 'Core i3-14100F': [L17, 110, 0, 83, 66],
  'Core i5-12400': [L17, 117, 6, 100, 92], 'Core i5-12400F': [L17, 117, 0, 100, 92], 'Core i5-12600K': [L17, 150, 7, 108, 122], 'Core i5-12600KF': [L17, 150, 0, 108, 122],
  'Core i5-13400': [L17, 148, 7, 106, 112], 'Core i5-13400F': [L17, 148, 0, 106, 112], 'Core i5-13500': [L17, 154, 7, 110, 138], 'Core i5-13600K': [L17, 181, 7, 124, 160], 'Core i5-13600KF': [L17, 181, 0, 124, 160],
  'Core i5-14400': [L17, 148, 7, 108, 116], 'Core i5-14400F': [L17, 148, 0, 108, 116], 'Core i5-14500': [L17, 154, 7, 112, 142], 'Core i5-14600K': [L17, 181, 7, 126, 166], 'Core i5-14600KF': [L17, 181, 0, 126, 166],
  'Core i7-12700': [L17, 180, 7, 114, 150], 'Core i7-12700F': [L17, 180, 0, 114, 150], 'Core i7-12700K': [L17, 190, 7, 116, 156], 'Core i7-12700KF': [L17, 190, 0, 116, 156], 'Core i7-13700K': [L17, 253, 7, 132, 206], 'Core i7-13700KF': [L17, 253, 0, 132, 206],
  'Core i7-14700': [L17, 219, 7, 130, 210], 'Core i7-14700F': [L17, 219, 0, 130, 210], 'Core i7-14700K': [L17, 253, 7, 135, 226], 'Core i7-14700KF': [L17, 253, 0, 135, 226],
  'Core i9-12900K': [L17, 241, 7, 122, 184], 'Core i9-12900KF': [L17, 241, 0, 122, 184], 'Core i9-13900F': [L17, 219, 0, 134, 236], 'Core i9-13900K': [L17, 253, 7, 138, 250], 'Core i9-13900KF': [L17, 253, 0, 138, 250],
  'Core i9-14900F': [L17, 219, 0, 135, 238], 'Core i9-14900K': [L17, 253, 7, 139, 254], 'Core i9-14900KF': [L17, 253, 0, 139, 254],
  'Core Ultra 5 225': [L18, 121, 11, 112, 122], 'Core Ultra 5 225F': [L18, 121, 0, 112, 122], 'Core Ultra 5 235': [L18, 121, 12, 116, 140], 'Core Ultra 5 245K': [L18, 159, 14, 122, 160], 'Core Ultra 5 245KF': [L18, 159, 0, 122, 160],
  'Core Ultra 5 250K Plus': [L18, 159, 14, 128, 190], 'Core Ultra 5 250KF Plus': [L18, 159, 0, 128, 190], 'Core Ultra 7 265': [L18, 182, 14, 126, 208], 'Core Ultra 7 265F': [L18, 182, 0, 126, 208], 'Core Ultra 7 265K': [L18, 250, 14, 130, 220], 'Core Ultra 7 265KF': [L18, 250, 0, 130, 220],
  'Core Ultra 7 270K Plus': [L18, 250, 14, 138, 250], 'Core Ultra 9 285K': [L18, 250, 14, 134, 262]
};
/* GPU: [watts, power supply the maker asks for, game score, work score] */
export const GPU = {
  'GTX 1630': [75, 300, 24, 20], 'GTX 1650': [75, 300, 38, 32], 'RTX 3050 6GB': [70, 300, 52, 54], 'RTX 3050 8GB': [130, 550, 64, 64], 'RTX 3060 12GB': [170, 550, 84, 92], 'RX 6500 XT': [107, 400, 42, 30], 'RX 6600': [132, 500, 82, 62], 'RX 6600 XT': [160, 500, 92, 68],
  'RTX 4060': [115, 550, 108, 108], 'RTX 4060 Ti': [165, 550, 128, 128], 'RX 7600': [165, 550, 102, 74], 'RX 7600 XT': [190, 600, 112, 84], 'Arc A380': [75, 300, 30, 34], 'Arc B570': [150, 550, 104, 92], 'Arc B580': [190, 600, 122, 106],
  'RTX 5050': [130, 550, 100, 100], 'RTX 5060': [145, 550, 130, 128], 'RTX 5060 Ti 8GB': [180, 600, 150, 150], 'RTX 5060 Ti 16GB': [180, 600, 155, 170], 'RX 9060 XT 8GB': [160, 550, 140, 102], 'RX 9060 XT 16GB': [170, 550, 152, 124],
  'RTX 5070': [250, 650, 210, 220], 'RTX 5070 Ti': [300, 750, 262, 280], 'RTX 5080': [360, 850, 300, 330], 'RTX 5090': [575, 1000, 430, 520], 'RX 9070 GRE': [220, 650, 190, 150], 'RX 9070': [220, 650, 215, 165], 'RX 9070 XT': [304, 750, 245, 185],
  'RTX 4070 Super': [220, 650, 200, 205], 'RTX 4070 Ti Super': [285, 750, 245, 262], 'RX 7800 XT': [263, 700, 190, 142]
};
/* Chipset: [socket, memory or null when the listing must say, how strong the board usually is (1 basic, 2 good, 3 strong)] */
export const CHIP = {
  A520: [A4, 'DDR4', 1], B450: [A4, 'DDR4', 1], B550: [A4, 'DDR4', 2], X570: [A4, 'DDR4', 3],
  A620: [A5, 'DDR5', 1], B650: [A5, 'DDR5', 2], B840: [A5, 'DDR5', 2], B850: [A5, 'DDR5', 3], X670: [A5, 'DDR5', 3], X870: [A5, 'DDR5', 3],
  H610: [L17, null, 1], B660: [L17, null, 2], B760: [L17, null, 2], H770: [L17, null, 2], Z690: [L17, null, 3], Z790: [L17, null, 3],
  H810: [L18, 'DDR5', 1], B860: [L18, 'DDR5', 3], Z890: [L18, 'DDR5', 3]
};
/* Sizes from the maker's page, used only when the shop does not give them. Match is on the cleaned title. */
export const COOLER = [
  [/bas u-?3p/, { h: 62, max: 100, socks: ['AM4'] }],
  [/ag200/, { h: 133, max: 95 }], [/ag400/, { h: 152, max: 150 }], [/ag500/, { h: 155, max: 190 }], [/ag620/, { h: 160, max: 230 }], [/ak400/, { h: 156, max: 180 }], [/ak620/, { h: 162, max: 240 }],
  [/assassin king 90/, { h: 125, max: 120 }], [/assassin x ?120/, { h: 151, max: 150 }], [/peerless assassin 120/, { h: 157, max: 230 }], [/phantom spirit 120/, { h: 157, max: 235 }], [/burst assassin 120/, { h: 157, max: 180 }], [/freezer 36/, { h: 159, max: 190 }], [/cr-?3000e/, { h: 155, max: 210 }]
];

/* Graphics card lengths from the maker or a large retailer's specification page (checked 12 Dec 2026). */
export const GPULEN = [
  [/zotac.*3050.*twin edge.*6gb/, 161.9], [/msi.*5050.*shadow 2x/, 197], [/pny.*5060 (?!ti).*dual fan/, 200], [/pny.*5060 ti.*dual fan/, 245],
  [/zotac.*5060 ti.*twin edge/, 220.5], [/xfx.*swift.*9060 ?xt.*triple/, 290]
];
/* Case sizes from retailer specification pages (checked 12 Dec 2026): [title, longest card, tallest cooler, boards, radiator] */
const ALL = ['ATX', 'Micro-ATX', 'Mini-ITX'];
export const CASE = [
  [/aura gc7\b/, { gpuMax: 300, coolMax: 155, forms: ALL, rad: 0 }], [/aura gc5 elite/, { gpuMax: 300, coolMax: 160, forms: ALL, rad: 0 }], [/aura gc9m elite/, { gpuMax: 280, coolMax: 155, forms: ['Micro-ATX', 'Mini-ITX'], rad: 0 }]
];
/* Boards whose chipset does not officially run the old Ryzen 3 3200G and Ryzen 5 3400G */
export const NO_OLD = ['A520', 'B550'];
