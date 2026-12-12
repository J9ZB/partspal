/* PartsPal reference catalogue.
   Prices, stock and physical sizes: public product listings of computia.me (Bahrain), read on 12 Dec 2026.
   Prices are REFERENCE prices in BHD, not live prices. Only parts that were in stock that day are listed.
   game / work: PartsPal's own rough relative scores (100 = entry level). They rank parts; they are not FPS or benchmark results.
   cpu.w = maximum sustained power from AMD/Intel specifications. cooler.max = PartsPal's cautious limit. */
(function (root) {
  var P = 'https://computia.me/?p=';
  var D = {
    priceDate: '2026-12-12',
    priceSource: 'computia.me public listings',
    cpu: [
      { id: 60714, n: 'AMD Ryzen 5 5500', bhd: 39, sock: 'AM4', ram: 'DDR4', w: 88, igpu: false, game: 78, work: 80 },
      { id: 27313, n: 'AMD Ryzen 5 7500F', bhd: 49.5, sock: 'AM5', ram: 'DDR5', w: 88, igpu: false, game: 118, work: 100 },
      { id: 29914, n: 'AMD Ryzen 5 8400F', bhd: 53, sock: 'AM5', ram: 'DDR5', w: 88, igpu: false, game: 100, work: 96 },
      { id: 74604, n: 'Intel Core i5-12400F', bhd: 60, sock: 'LGA1700', ram: 'DDR4/DDR5', w: 117, igpu: false, game: 100, work: 92 },
      { id: 23412, n: 'AMD Ryzen 5 8500G', bhd: 64, sock: 'AM5', ram: 'DDR5', w: 88, igpu: true, game: 92, work: 84 },
      { id: 76248, n: 'AMD Ryzen 5 9500F', bhd: 65, sock: 'AM5', ram: 'DDR5', w: 88, igpu: false, game: 124, work: 106 },
      { id: 50333, n: 'Intel Core Ultra 5 225F', bhd: 65, sock: 'LGA1851', ram: 'DDR5', w: 121, igpu: false, game: 112, work: 122 },
      { id: 17973, n: 'Intel Core i5-14400F', bhd: 68, sock: 'LGA1700', ram: 'DDR4/DDR5', w: 148, igpu: false, game: 108, work: 116 },
      { id: 27044, n: 'AMD Ryzen 5 9600X', bhd: 73.5, sock: 'AM5', ram: 'DDR5', w: 88, igpu: true, game: 128, work: 110 },
      { id: 17039, n: 'AMD Ryzen 7 7700', bhd: 81.5, sock: 'AM5', ram: 'DDR5', w: 88, igpu: true, game: 124, work: 132 },
      { id: 51675, n: 'Intel Core Ultra 5 245K', bhd: 92, sock: 'LGA1851', ram: 'DDR5', w: 159, igpu: true, game: 122, work: 160 },
      { id: 27043, n: 'AMD Ryzen 7 9700X', bhd: 115, sock: 'AM5', ram: 'DDR5', w: 88, igpu: true, game: 132, work: 142 },
      { id: 30444, n: 'AMD Ryzen 7 7800X3D', bhd: 116.5, sock: 'AM5', ram: 'DDR5', w: 162, igpu: true, game: 160, work: 128 },
      { id: 45370, n: 'Intel Core Ultra 7 265K', bhd: 140, sock: 'LGA1851', ram: 'DDR5', w: 250, igpu: true, game: 130, work: 220 },
      { id: 32493, n: 'AMD Ryzen 9 9900X', bhd: 163, sock: 'AM5', ram: 'DDR5', w: 162, igpu: true, game: 134, work: 205 },
      { id: 32873, n: 'AMD Ryzen 7 9800X3D', bhd: 169, sock: 'AM5', ram: 'DDR5', w: 162, igpu: true, game: 178, work: 150 }
    ],
    board: [
      { id: 50677, n: 'ASUS H610M-K D4', bhd: 32.5, sock: 'LGA1700', ram: 'DDR4', form: 'Micro-ATX', tier: 1 },
      { id: 50671, n: 'MSI PRO H610M-G', bhd: 40, sock: 'LGA1700', ram: 'DDR5', form: 'Micro-ATX', tier: 1 },
      { id: 70087, n: 'ASUS PRIME A620AM-A', bhd: 42, sock: 'AM5', ram: 'DDR5', form: 'Micro-ATX', tier: 1 },
      { id: 73528, n: 'Gigabyte H810M K', bhd: 45, sock: 'LGA1851', ram: 'DDR5', form: 'Micro-ATX', tier: 1 },
      { id: 69486, n: 'ASUS PRIME B760M-K', bhd: 45.5, sock: 'LGA1700', ram: 'DDR5', form: 'Micro-ATX', tier: 2 },
      { id: 19700, n: 'MSI PRO B650M-B', bhd: 48.5, sock: 'AM5', ram: 'DDR5', form: 'Micro-ATX', tier: 2 },
      { id: 76572, n: 'ASUS TUF A620AM-PLUS WiFi', bhd: 52, sock: 'AM5', ram: 'DDR5', form: 'Micro-ATX', tier: 2, wifi: true },
      { id: 70816, n: 'Gigabyte B860M DS3H', bhd: 65, sock: 'LGA1851', ram: 'DDR5', form: 'Micro-ATX', tier: 2 },
      { id: 48230, n: 'Gigabyte B850M Eagle WiFi6E', bhd: 69, sock: 'AM5', ram: 'DDR5', form: 'Micro-ATX', tier: 3, wifi: true },
      { id: 46770, n: 'Gigabyte B860M Eagle Plus WiFi6E', bhd: 80, sock: 'LGA1851', ram: 'DDR5', form: 'Micro-ATX', tier: 3, wifi: true },
      { id: 43239, n: 'Gigabyte B850 Eagle WiFi6E', bhd: 85, sock: 'AM5', ram: 'DDR5', form: 'ATX', tier: 3, wifi: true }
    ],
    ram: [
      { id: 76156, n: 'Juhor RGB 16GB (2x8GB) DDR4-3200', bhd: 65, type: 'DDR4', gb: 16 },
      { id: 76350, n: 'ACE Flare 16GB (1x16GB) DDR5-5600', bhd: 95, type: 'DDR5', gb: 16 },
      { id: 74574, n: 'ACE Flare 16GB (1x16GB) DDR5-6000', bhd: 100, type: 'DDR5', gb: 16 },
      { id: 76344, n: 'ACE Flare 32GB (2x16GB) DDR5-5600', bhd: 195, type: 'DDR5', gb: 32 },
      { id: 70221, n: 'ACE Flare 32GB (2x16GB) DDR5-6000', bhd: 200, type: 'DDR5', gb: 32 }
    ],
    ssd: [
      { id: 78441, n: 'Addlink S70 Lite 512GB NVMe', bhd: 35, gb: 512 },
      { id: 32309, n: 'Kingston NV3 1TB NVMe', bhd: 60, gb: 1000 },
      { id: 70514, n: 'Lexar NQ780 1TB NVMe', bhd: 62, gb: 1000 },
      { id: 73503, n: 'ACE A7 Pro 2TB NVMe', bhd: 115, gb: 2000 },
      { id: 70516, n: 'WD Blue SN5000 2TB NVMe', bhd: 117, gb: 2000 }
    ],
    gpu: [
      { id: 47265, n: 'ZOTAC RTX 5050 Twin Edge 8GB', bhd: 192.5, w: 130, psu: 550, len: 220.5, game: 100, work: 100 },
      { id: 76005, n: 'Palit RTX 5060 OC White 8GB', bhd: 227.7, w: 145, psu: 550, len: 262.1, game: 130, work: 128 },
      { id: 78210, n: 'PowerColor RX 9070 Reaper 16GB', bhd: 346.5, w: 220, psu: 650, len: 289, game: 215, work: 165 },
      { id: 80053, n: 'ZOTAC RTX 5060 Ti 16GB Twin Edge', bhd: 379, w: 180, psu: 600, len: 220.5, game: 155, work: 170 },
      { id: 78211, n: 'PowerColor RX 9070 XT Reaper 16GB', bhd: 429, w: 304, psu: 750, len: 289, game: 245, work: 185 },
      { id: 80181, n: 'ZOTAC RTX 5070 Twin Edge 12GB', bhd: 430, w: 250, psu: 650, len: 241.5, game: 210, work: 220 },
      { id: 70500, n: 'ASUS PRIME RTX 5070 Ti 16GB', bhd: 645, w: 300, psu: 750, len: 304, game: 262, work: 280 }
    ],
    cooler: [
      { id: 63806, n: 'DeepCool AG400 G2 ARGB', bhd: 10.5, h: 150, max: 150 },
      { id: 80736, n: 'Thermalright Assassin King 90 V2', bhd: 15.5, h: 125, max: 120 },
      { id: 80725, n: 'Arctic Freezer 36 A-RGB', bhd: 16, h: 159, max: 190 },
      { id: 67310, n: 'Thermalright Peerless Assassin 120', bhd: 20, h: 157, max: 230 },
      { id: 67873, n: 'Thermalright Aqua Elite 360 V3 (liquid)', bhd: 35, h: 0, rad: 360, max: 300 }
    ],
    psu: [
      { id: 35223, n: 'Tortox 350W 80+ White', bhd: 9, w: 350, grade: 'White' },
      { id: 51296, n: 'DeepCool PF700X 700W 80+ Bronze', bhd: 22.5, w: 700, grade: 'Bronze' },
      { id: 62662, n: 'Lian Li RB 750W 80+ Bronze', bhd: 33, w: 750, grade: 'Bronze' },
      { id: 57562, n: 'DeepCool PQ750G 750W 80+ Gold', bhd: 39.9, w: 750, grade: 'Gold' },
      { id: 75936, n: 'MSI PAG G850LS 850W 80+ Gold', bhd: 46, w: 850, grade: 'Gold' },
      { id: 57564, n: 'DeepCool PQ1000G 1000W 80+ Gold', bhd: 56, w: 1000, grade: 'Gold' }
    ],
    case: [
      { id: 17976, n: 'DarkFlash A290', bhd: 18.5, gpuMax: 260, coolMax: 160, forms: ['ATX', 'Micro-ATX', 'Mini-ITX'], rad: 0 },
      { id: 47381, n: 'DarkFlash DK352 Plus', bhd: 20, gpuMax: 340, coolMax: 160, forms: ['ATX', 'Micro-ATX', 'Mini-ITX'], rad: 360 },
      { id: 54101, n: 'Zalman Z3 Iceberg', bhd: 25, gpuMax: 315, coolMax: 163, forms: ['ATX', 'Micro-ATX', 'Mini-ITX'], rad: 360 },
      { id: 45144, n: 'DeepCool CH260', bhd: 26, gpuMax: 388, coolMax: 174, forms: ['Micro-ATX', 'Mini-ITX'], rad: 0 },
      { id: 47761, n: 'Montech X5', bhd: 30, gpuMax: 410, coolMax: 165, forms: ['ATX', 'Micro-ATX', 'Mini-ITX'], rad: 360 },
      { id: 33311, n: 'Lian Li LANCOOL 207', bhd: 33, gpuMax: 375, coolMax: 180, forms: ['ATX', 'Micro-ATX', 'Mini-ITX'], rad: 360 }
    ]
  };
  D.link = function (p) { return P + p.id; };
  root.PP_DATA = D;
  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
