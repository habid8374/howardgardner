/* Estrellas más brillantes del cielo (catálogo público, época J2000).
   [ascensión recta en horas, declinación en grados, magnitud, nombre opcional] */
export type Estrella = [number, number, number, string?];

export const ESTRELLAS: Record<string, Estrella> = {
  // Orión
  betelgeuse: [5.919, 7.407, 0.45, "Betelgeuse"], rigel: [5.242, -8.202, 0.18, "Rigel"], bellatrix: [5.419, 6.35, 1.64],
  saiph: [5.796, -9.67, 2.07], alnitak: [5.679, -1.943, 1.77], alnilam: [5.604, -1.202, 1.69], mintaka: [5.533, -0.299, 2.23], meissa: [5.585, 9.934, 3.39],
  // Can Mayor y Menor
  sirio: [6.752, -16.716, -1.46, "Sirio|Sirius"], adhara: [6.977, -28.972, 1.5], wezen: [7.14, -26.393, 1.83], mirzam: [6.378, -17.956, 1.98], aludra: [7.402, -29.303, 2.45],
  procyon: [7.655, 5.225, 0.34, "Proción|Procyon"],
  // Cruz del Sur y Centauro
  acrux: [12.443, -63.099, 0.77], mimosa: [12.795, -59.689, 1.25], gacrux: [12.519, -57.113, 1.59], deltacru: [12.252, -58.749, 2.79],
  rigilkent: [14.66, -60.835, -0.27, "Alfa Centauri|Alpha Centauri"], hadar: [14.064, -60.373, 0.61], menkent: [14.111, -36.37, 2.06],
  // Escorpión
  antares: [16.49, -26.432, 1.06, "Antares"], dschubba: [16.006, -22.622, 2.29], acrab: [16.091, -19.806, 2.56], pisco: [15.981, -26.114, 2.89],
  sigsco: [16.353, -25.593, 2.88], tausco: [16.598, -28.216, 2.82], epssco: [16.836, -34.293, 2.29], musco: [16.864, -38.047, 3.0],
  zetsco: [16.91, -42.362, 3.6], etasco: [17.203, -43.239, 3.3], sargas: [17.622, -42.998, 1.86], iotsco: [17.793, -40.127, 2.99],
  kapsco: [17.708, -39.03, 2.39], shaula: [17.56, -37.104, 1.62],
  // Sagitario
  kausaus: [18.403, -34.385, 1.79], nunki: [18.921, -26.297, 2.05], ascella: [19.043, -29.88, 2.6], kausmed: [18.35, -29.828, 2.7],
  kausbor: [18.466, -25.422, 2.8], alnasl: [18.097, -30.424, 2.99], phisgr: [18.761, -26.991, 3.17], tausgr: [19.116, -27.671, 3.3],
  // Tauro y Pléyades
  aldebaran: [4.599, 16.509, 0.87, "Aldebarán|Aldebaran"], elnath: [5.438, 28.608, 1.65], ain: [4.477, 19.18, 3.5],
  alcyone: [3.791, 24.105, 2.87], electra: [3.748, 24.113, 3.7], maia: [3.763, 24.368, 3.87], merope: [3.772, 23.948, 4.18], taygeta: [3.754, 24.467, 4.3], atlas: [3.819, 24.053, 3.6],
  // Géminis, Auriga, Carina
  pollux: [7.755, 28.026, 1.14], castor: [7.577, 31.888, 1.58], capella: [5.278, 45.998, 0.08, "Capella"],
  canopus: [6.399, -52.696, -0.74, "Canopus"], miaplacidus: [9.22, -69.717, 1.67], avior: [8.375, -59.51, 1.86], regor: [8.159, -47.337, 1.83], naos: [8.06, -40.003, 2.25],
  // Leo, Virgo, Boyero, Cuervo, Hidra
  regulus: [10.14, 11.967, 1.35], denebola: [11.818, 14.572, 2.13], algieba: [10.333, 19.842, 2.0], zosma: [11.235, 20.524, 2.56],
  spica: [13.42, -11.161, 0.97, "Espiga|Spica"], arcturus: [14.261, 19.182, -0.05, "Arturo|Arcturus"],
  gienah: [12.263, -17.542, 2.59], kraz: [12.573, -23.397, 2.65], algorab: [12.498, -16.515, 2.95], minkar: [12.169, -22.62, 3.0], alphard: [9.46, -8.659, 1.98],
  // Verano del norte: el triángulo
  vega: [18.616, 38.784, 0.03, "Vega"], altair: [19.846, 8.868, 0.76, "Altair"], deneb: [20.69, 45.28, 1.25, "Deneb"],
  rasalhague: [17.582, 12.56, 2.08], alphecca: [15.578, 26.715, 2.23],
  // Sur profundo
  achernar: [1.629, -57.237, 0.46, "Achernar"], fomalhaut: [22.961, -29.622, 1.16, "Fomalhaut"], alnair: [22.137, -46.961, 1.74], peacock: [20.427, -56.735, 1.94], atria: [16.811, -69.028, 1.91],
  // Osa Mayor, Polar, Casiopea
  dubhe: [11.062, 61.751, 1.79], merak: [11.031, 56.382, 2.37], phecda: [11.897, 53.695, 2.44], megrez: [12.257, 57.033, 3.31],
  alioth: [12.9, 55.96, 1.77], mizar: [13.399, 54.925, 2.27], alkaid: [13.792, 49.313, 1.86], polaris: [2.53, 89.264, 1.98, "Polar|Polaris"],
  caph: [0.153, 59.15, 2.28], schedar: [0.675, 56.537, 2.24], gammacas: [0.945, 60.717, 2.15], ruchbah: [1.43, 60.235, 2.68], segin: [1.907, 63.67, 3.35],
  // Otoño del norte
  markab: [23.079, 15.205, 2.49], scheat: [23.063, 28.083, 2.42], algenib: [0.22, 15.184, 2.83], alpheratz: [0.14, 29.091, 2.06],
  mirach: [1.162, 35.621, 2.05], almach: [2.065, 42.33, 2.1], hamal: [2.12, 23.462, 2.0], mirfak: [3.405, 49.861, 1.79], algol: [3.136, 40.956, 2.1],
};

/* Líneas de las constelaciones. Las que tienen ficha (orion, cruz, escorpion) se pueden tocar. */
export const CONSTELACIONES: Record<string, [string, string][]> = {
  orion: [["meissa", "betelgeuse"], ["meissa", "bellatrix"], ["betelgeuse", "alnitak"], ["bellatrix", "mintaka"], ["mintaka", "alnilam"], ["alnilam", "alnitak"], ["alnitak", "saiph"], ["mintaka", "rigel"]],
  cruz: [["acrux", "gacrux"], ["mimosa", "deltacru"]],
  escorpion: [["acrab", "dschubba"], ["dschubba", "pisco"], ["dschubba", "sigsco"], ["sigsco", "antares"], ["antares", "tausco"], ["tausco", "epssco"], ["epssco", "musco"], ["musco", "zetsco"], ["zetsco", "etasco"], ["etasco", "sargas"], ["sargas", "iotsco"], ["iotsco", "kapsco"], ["kapsco", "shaula"]],
  canmayor: [["mirzam", "sirio"], ["sirio", "wezen"], ["wezen", "adhara"], ["wezen", "aludra"]],
  sagitario: [["kausaus", "kausmed"], ["kausmed", "kausbor"], ["kausbor", "phisgr"], ["phisgr", "nunki"], ["nunki", "tausgr"], ["tausgr", "ascella"], ["ascella", "phisgr"], ["ascella", "kausaus"], ["kausaus", "alnasl"], ["alnasl", "kausmed"]],
  tauro: [["aldebaran", "ain"], ["ain", "elnath"]],
  geminis: [["castor", "pollux"]],
  leo: [["regulus", "algieba"], ["algieba", "zosma"], ["zosma", "denebola"], ["denebola", "regulus"]],
  cuervo: [["gienah", "algorab"], ["algorab", "kraz"], ["kraz", "minkar"], ["minkar", "gienah"]],
  osamayor: [["dubhe", "merak"], ["merak", "phecda"], ["phecda", "megrez"], ["megrez", "dubhe"], ["megrez", "alioth"], ["alioth", "mizar"], ["mizar", "alkaid"]],
  casiopea: [["caph", "schedar"], ["schedar", "gammacas"], ["gammacas", "ruchbah"], ["ruchbah", "segin"]],
  pegaso: [["markab", "scheat"], ["scheat", "alpheratz"], ["alpheratz", "algenib"], ["algenib", "markab"], ["alpheratz", "mirach"], ["mirach", "almach"]],
  centauro: [["rigilkent", "hadar"]],
};

/* Sabanalarga, Atlántico */
export const SABANALARGA = { lat: 10.632, lon: -74.921 };
