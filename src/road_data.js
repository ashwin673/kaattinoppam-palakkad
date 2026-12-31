export const HIGHWAY_SEGMENTS = [
  // Town core ring (wider realistic arterial roads)
  { ax: -140, az: -150, bx: 150, bz: -150, w: 18, label: 'Town Ring N' },
  { ax: -140, az: 145, bx: 150, bz: 145, w: 18, label: 'Town Ring S' },
  { ax: -140, az: -150, bx: -140, bz: 145, w: 17, label: 'Town Ring W' },
  { ax: 150, az: -150, bx: 150, bz: 32, w: 18, label: 'Stadium Bypass North', highway: true },
  { ax: 150, az: 32, bx: 150, bz: 145, w: 18, label: 'Stadium Bypass South', highway: true },

  // NH-544 4-Lane Divided Highway East: Sultanpet -> Stadium -> Kalmandapam -> Chandranagar -> Kanjikode -> Walayar Border!
  { ax: 50, az: 0, bx: 165, bz: 32, w: 22, label: 'Stadium Link', highway: true },
  { ax: 165, az: 32, bx: 150, bz: 32, w: 18, label: 'Town Ring Connector', highway: true },
  // Sultanpet roundabout north exit connects the bypass to Victoria Road around the fort.
  { ax: 50, az: 0, bx: 40, bz: -40, w: 14, label: 'Sultanpet North Roundabout Exit' },
  { ax: 40, az: -40, bx: 0, bz: -40, w: 14, label: 'Fort North Public Road' },
  { ax: 0, az: -40, bx: -40, bz: -40, w: 14, label: 'Fort North Public Road West' },
  { ax: -40, az: -40, bx: -49, bz: 0, w: 14, label: 'Fort West Public Road' },
  { ax: -49, az: 0, bx: -40, bz: 40, w: 14, label: 'Fort West Public Road South' },
  { ax: -40, az: 40, bx: 0, bz: 49, w: 14, label: 'Fort South Public Road West' },
  { ax: 0, az: 49, bx: 40, bz: 40, w: 14, label: 'Fort South Public Road East' },
  { ax: 40, az: 40, bx: 49, bz: 0, w: 14, label: 'Fort East Public Road' },
  { ax: 0, az: 40, bx: 0, bz: 49, w: 14, label: 'South Road Connector' },
  { ax: -40, az: 0, bx: -49, bz: 0, w: 14, label: 'West Road Connector' },
  { ax: 165, az: 32, bx: 295, bz: -24, w: 24, label: 'NH-544 Kalmandapam', highway: true },
  { ax: 295, az: -24, bx: 465, bz: -72, w: 24, label: 'NH-544 Chandranagar', highway: true },
  { ax: 465, az: -72, bx: 695, bz: -108, w: 24, label: 'NH-544 Kanjikode', highway: true },
  { ax: 695, az: -108, bx: 895, bz: -135, w: 24, label: 'NH-544 Walayar Gap', highway: true },

  // NH-544 South-West: Palakkad Fort -> Alathur Bypass
  { ax: 0, az: 40, bx: -455, bz: 620, w: 22, label: 'NH-544 Alathur Rd', highway: true },

  // NH-966 North-West: Fort -> Victoria -> Kalpathy -> Olavakkode Railway -> Mannarkkad
  { ax: 0, az: -40, bx: -12, bz: -135, w: 18, label: 'Victoria College Rd' },
  { ax: -12, az: -135, bx: -55, bz: -265, w: 18, label: 'Kalpathy Heritage Rd' },
  { ax: -55, az: -265, bx: -290, bz: -310, w: 20, label: 'Olavakkode Rd', highway: true },
  { ax: -290, az: -310, bx: -690, bz: -610, w: 20, label: 'NH-966 Mannarkkad Rd', highway: true },

  // Malampuzha Dam Road (NE)
  { ax: 86, az: -185, bx: 350, bz: -560, w: 18, label: 'Malampuzha Dam Rd', highway: true },
  { ax: 40, az: -40, bx: 86, bz: -185, w: 17, label: 'Hospital–Workshop Rd' },

  // Palakkad -> KSRTC -> Chittur -> Kollengode Palace (SE)
  { ax: 125, az: 145, bx: 470, bz: 420, w: 19, label: 'Palakkad–Chittur Rd', highway: true },
  { ax: 470, az: 420, bx: 420, bz: 815, w: 17, label: 'Kollengode Paddy Rd' },

  // Palakkad -> Residential Colony -> Ottapalam & Bharathapuzha River (W)
  { ax: -40, az: 0, bx: -145, bz: 68, w: 16, label: 'Colony Lane' },
  { ax: -145, az: 68, bx: -845, bz: 225, w: 20, label: 'Ottapalam Rd', highway: true },

  // Long Scenic Cross-District Loop Highways
  { ax: -455, az: 620, bx: 420, bz: 815, w: 16, label: 'Alathur–Kollengode Link' },
  { ax: -455, az: 620, bx: -845, bz: 225, w: 16, label: 'Ottapalam–Alathur Link' },
  { ax: 350, az: -560, bx: 895, bz: -135, w: 16, label: 'Malampuzha–Walayar Rd' },
  { ax: -690, az: -610, bx: 350, bz: -560, w: 16, label: 'Foothills Scenic Hwy' }
];

export const VEHICLE_RESTRICTED_ZONES = [
  // Courtyard and pedestrian gateway excluded from every motor-vehicle route.
  { minX: -18.8, maxX: 18.8, minZ: -18.8, maxZ: 18.8, label: 'Palakkad Fort pedestrian zone' }
];

