export const LOCO_SPEC = {
  model: 'WAP-7',
  roadNumber: '30764',
  shedCode: 'SRC',
  liveryName: 'Azadi Ka Amrit Mahotsav',
  wheelArrangement: 'Co-Co',
  gaugeMm: 1676,
  maxSpeedKmh: 160,
  speedStepKmh: 20,
} as const;

// World dimensions (1 unit = 1 meter)
export const TRACK_GAUGE = 1.676; // Indian Broad Gauge center-to-center
export const HALF_GAUGE = TRACK_GAUGE / 2;
export const RAIL_TOP_Y = 0.51;
export const WHEEL_RADIUS = 0.546; // ~1092 mm diameter (WAP-7 standard)
export const AXLE_Y = RAIL_TOP_Y + WHEEL_RADIUS; // 1.056 m

export const BODY_LENGTH = 20.1;
export const HALF_BODY_LENGTH = BODY_LENGTH / 2; // 10.05 m
export const BODY_WIDTH = 3.14;
export const HALF_BODY_WIDTH = BODY_WIDTH / 2; // 1.57 m
export const CHASSIS_BOTTOM_Y = 1.18;
export const CHASSIS_DECK_Y = 1.52;
export const ROOF_BASE_Y = 3.92;
export const ROOF_CROWN_Y = 4.06;

export const BOGIE_CENTER_Z = 5.72; // +/- Z for front & rear Co-Co bogies
export const BOGIE_AXLE_OFFSETS = [-1.92, 0, 1.92] as const;

// Coach & Freight shared Broad Gauge dimensions (visual approximations in meters)
export const COACH_WHEEL_RADIUS = 0.458; // ~915 mm coach wheel diameter
export const WAGON_WHEEL_RADIUS = 0.50; // ~1000 mm freight wheel diameter
export const LHB_COACH_LENGTH = 23.54;
export const ICF_COACH_LENGTH = 21.34;
export const COACH_WIDTH = 3.22;
export const COUPLER_GAP_LHB = 0.62;
export const COUPLER_GAP_ICF = 0.78;
export const MAX_COACH_COUNT = 18;

// Extended track bounds so up to 18-coach trains fit completely on ballasted track
export const CONTACT_WIRE_Y = 5.56; // 25kV OHE contact wire height (~5.05m above railhead)
export const CATENARY_WIRE_Y = 6.65; // Messenger wire at OHE mast
export const OHE_SPAN_LENGTH = 45; // Mast spacing along track (meters)
export const TRACK_Z_MIN = -540; // Rear track extent for full 18-coach formations
export const TRACK_Z_MAX = 150; // Forward track extent ahead of locomotive
export const TRACK_HALF_SPAN = 90; // Legacy ref kept for compatibility
export const SLEEPER_SPACING = 0.65;

export const SKY_HORIZON_COLOR = 0xdbe6f2;
