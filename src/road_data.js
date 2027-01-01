// Single Source of Truth for Palakkad Road Geometry (shared by 3D world, GPS map, navigation & tests)
export const ROAD_COORDS = [-120, -40, 40, 120];
export const ROAD_WIDTH = 14;

// Central Sultanpet Roundabout (positioned safely East of Fort moat edge x=29.5!)
export const ROUNDABOUT = {
  x: 40,
  z: 0,
  islandRadius: 4.4,
  outerRadius: 10.6,
  laneRadius: 7.8 // Clear of both moat/bollards (x=30.55) and island curb (x=35.6)
};

// Palakkad Fort restricted vehicle bounds (pedestrians walk freely across East bridge x=20..30 into courtyard!)
export const FORT_BOUNDS = {
  moatHalf: 29.5,
  islandHalf: 22.0,
  wallCenter: 20.5,
  wallThick: 3.2,
  bridgeEntryX: 30.0,
  bridgeHalfW: 4.2,
  interiorHalf: 18.8
};

export const HIGHWAY_SEGMENTS = [
  // Town core ring (wider realistic arterial roads)
  { ax: -140, az: -150, bx: 150, bz: -150, w: 18, label: 'Town Ring N' },
  { ax: -140, az: 145, bx: 150, bz: 145, w: 18, label: 'Town Ring S' },
  { ax: -140, az: -150, bx: -140, bz: 145, w: 17, label: 'Town Ring W' },
  { ax: 150, az: -150, bx: 150, bz: 145, w: 18, label: 'Stadium Bypass', highway: true },

  // NH-544 4-Lane Divided Highway East: Roundabout -> Stadium -> Kalmandapam -> Chandranagar -> Kanjikode -> Walayar Border!
  { ax: 47.4, az: 0, bx: 165, bz: 32, w: 22, label: 'Stadium Link', highway: true },
  { ax: 165, az: 32, bx: 295, bz: -24, w: 24, label: 'NH-544 Kalmandapam', highway: true },
  { ax: 295, az: -24, bx: 465, bz: -72, w: 24, label: 'NH-544 Chandranagar', highway: true },
  { ax: 465, az: -72, bx: 695, bz: -108, w: 24, label: 'NH-544 Kanjikode', highway: true },
  { ax: 695, az: -108, bx: 880, bz: -135, w: 24, label: 'NH-544 Walayar Gap', highway: true },

  // NH-544 South-West: South Town Road -> Alathur Bypass (clears Fort!)
  { ax: -40, az: 40, bx: -455, bz: 620, w: 22, label: 'NH-544 Alathur Rd', highway: true },

  // NH-966 North-West: North Town Road -> Victoria -> Kalpathy -> Olavakkode Railway -> Mannarkkad
  { ax: -12, az: -40, bx: -12, bz: -135, w: 18, label: 'Victoria College Rd' },
  { ax: -12, az: -135, bx: -55, bz: -265, w: 18, label: 'Kalpathy Heritage Rd' },
  { ax: -55, az: -265, bx: -290, bz: -310, w: 20, label: 'Olavakkode Rd', highway: true },
  { ax: -290, az: -310, bx: -690, bz: -610, w: 20, label: 'NH-966 Mannarkkad Rd', highway: true },

  // Malampuzha Dam Road (NE)
  { ax: 86, az: -185, bx: 350, bz: -545, w: 18, label: 'Malampuzha Dam Rd', highway: true },
  { ax: 40, az: -40, bx: 86, bz: -185, w: 17, label: 'Hospital–Workshop Rd' },
  // Branch from town center to the public forecourt south of District Hospital.
  // Keep its endpoint outside the hospital footprint, but inside the mission's
  // 12m arrival radius so both players and routed traffic can reach the scene.
  { ax: 40, az: -40, bx: 96, bz: -109, w: 14, label: 'District Hospital Access' },

  // Palakkad -> KSRTC -> Chittur -> Kollengode Palace (SE)
  { ax: 125, az: 145, bx: 470, bz: 420, w: 19, label: 'Palakkad–Chittur Rd', highway: true },
  { ax: 470, az: 420, bx: 420, bz: 815, w: 17, label: 'Kollengode Paddy Rd' },

  // Palakkad -> Residential Colony -> Ottapalam & Bharathapuzha River (W)
  { ax: -40, az: 0, bx: -145, bz: 68, w: 16, label: 'Colony Lane' },
  { ax: -145, az: 68, bx: -845, bz: 225, w: 20, label: 'Ottapalam Rd', highway: true },

  // Long Scenic Cross-District Loop Highways
  { ax: -455, az: 620, bx: 420, bz: 815, w: 16, label: 'Alathur–Kollengode Link' },
  { ax: -455, az: 620, bx: -845, bz: 225, w: 16, label: 'Ottapalam–Alathur Link' },
  { ax: 350, az: -545, bx: 880, bz: -135, w: 16, label: 'Malampuzha–Walayar Rd' },
  { ax: -690, az: -610, bx: 350, bz: -545, w: 16, label: 'Foothills Scenic Hwy' }
];
