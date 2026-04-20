// Hand-written editorial content for segments. Keyed by segment id (the
// 0-based order from Port Republic downstream). Segments without an entry
// here fall back to a minimal detail view.

export type AfterwardsStop = {
  name: string
  tagline: string
  address: string
  url?: string
}

export type SegmentDetail = {
  description: string[]
  putIn: {
    name: string
    notes: string[]
  }
  takeOut: {
    name: string
    notes: string[]
  }
  afterwards: AfterwardsStop[]
}

export const SEGMENT_DETAILS: Record<number, SegmentDetail> = {
  0: {
    description: [
      "A relaxed stretch just below the South Fork's formation at Port Republic. Steady current with a mix of shallow riffles and slower pools. Mostly open farmland with long views of the surrounding ridges.",
      "Can run shallow in late summer. In normal flow, it's an easy, continuous float.",
    ],
    putIn: {
      name: 'Port Republic Boat Launch',
      notes: [
        'Gravel access near the confluence',
        'Parking available, but limited',
        'Short, easy carry to the water',
      ],
    },
    takeOut: {
      name: 'Island Ford Boat Ramp',
      notes: ['Roadside access', 'Small parking area', 'Straightforward exit'],
    },
    afterwards: [
      {
        name: "Hank's Grille & Catering",
        tagline: 'BBQ, burgers, and beer',
        address: '49 Bloomer Springs Rd, McGaheysville, VA 22840',
        url: 'https://www.hanksgrilleandcatering.com',
      },
      {
        name: "Kline's Dairy Bar",
        tagline: 'Rotating weekly flavors, shakes, sundaes',
        address: '58 E Wolfe St, Harrisonburg, VA 22802',
        url: 'https://klinesdairybar.com',
      },
    ],
  },
  1: {
    description: [
      'A classic mid-sized float — roughly 150 feet of river width — with deep pools, drop-offs, long riffles, and a handful of small islands. Good summer smallmouth water; the pace stays easy with a few Class I features to keep things interesting.',
      'Heads up near the end: the backwaters of Shenandoah Dam form a slow power pool for the last stretch into Elkton. Plan on paddling — or drifting patiently — through it.',
    ],
    putIn: {
      name: 'Island Ford Boat Ramp',
      notes: [
        'Concrete ramp beside the Rt. 649 bridge, south of Elkton',
        '~15 gravel spaces; overflow parking on Captain Yancey Road',
        'Keep the trailer loop clear — DWR does ticket',
      ],
    },
    takeOut: {
      name: 'Elkton Landing',
      notes: [
        'Under the Route 33 Business bridge',
        'Concrete ramp with a stone-beach extension for low water',
        'Big gravel lot, easy exit',
      ],
    },
    afterwards: [
      {
        name: 'Log Cabin Barbecue',
        tagline: 'Traditional dining room, proper pit-smoked BBQ',
        address: '11672 Spotswood Trail, Elkton, VA 22827',
        url: 'https://www.logcabinbarbecueva.com',
      },
      {
        name: 'Old 33 Beer & Burger Grill',
        tagline: 'Casual burgers and local beer, low-key vibe',
        address: '159 W Rockingham St, Elkton, VA 22827',
        url: 'https://www.facebook.com/old33bbg',
      },
      {
        name: 'Elkton Brewing Co.',
        tagline: 'Small-batch craft beer in a restored 1890 mill building',
        address: '100 5th St, Elkton, VA 22827',
        url: 'https://www.elktonbrewing.com',
      },
    ],
  },
  2: {
    description: [
      'A scenic ~6.5-mile float on a wider stretch of river (averaging 200 feet across) with deep pools, long riffles, and occasional small Class I runs. Tree-lined banks open into farmland views; strong smallmouth, rock bass, and redbreast sunfish water if you want to fish.',
      'Important: the low-head Shenandoah hydropower dam sits right at the take-out. Pull out at the Riverside ramp — do not drift past. The current slows through the power pool in the final mile, so give yourself time to paddle in.',
    ],
    putIn: {
      name: 'Elkton Landing',
      notes: [
        'Under the Route 33 Business bridge',
        'Concrete ramp with a stone-beach extension for low water',
        'Big gravel lot, easy launch',
      ],
    },
    takeOut: {
      name: 'Shenandoah Landing & River Park',
      notes: [
        '315 Morrison Street, Town of Shenandoah',
        'Barrier-free concrete ramp',
        'Day-use park with picnic area, paved trail, and gazebo',
      ],
    },
    afterwards: [
      {
        name: "Rudy's Diner",
        tagline:
          'Hand-cut fries, fresh-patted burgers, homemade desserts — the town classic',
        address: '418 N 5th St, Shenandoah, VA 22849',
        url: 'https://www.facebook.com/ShenandoahVa',
      },
    ],
  },
  3: {
    description: [
      'One of the longer legs of the South Fork — about 9 miles, plan on 4+ hours at a relaxed pace. Big open runs, deep pools, and enough riffles to keep momentum; the river begins its long slide into Page Valley with ridge views on both sides.',
      'Put in well below the Shenandoah Dam (the take-out from the last leg). From here it is uninterrupted river, no dams or required portages, to Grove Hill.',
    ],
    putIn: {
      name: 'Shenandoah Landing & River Park',
      notes: [
        '315 Morrison Street, Town of Shenandoah',
        'Barrier-free concrete ramp',
        'Day-use park with picnic area and restrooms',
      ],
    },
    takeOut: {
      name: 'Grove Hill Landing',
      notes: [
        'Off Grove Hill River Road (Rt. 650), ~1 mi off US-340',
        'Gravel/dirt ramp — canoe & kayak friendly, not built for trailers',
        'Large gravel lot, look for the orange triangle painted on the tree',
      ],
    },
    afterwards: [
      {
        name: "Kite's Store",
        tagline:
          'Country store on US-340 — hot breakfast sandwiches, deli lunches, cold beer; "just like mom\'s"',
        address: '4258 US-340, Shenandoah, VA 22849',
        url: 'https://www.facebook.com/therealkitesstore',
      },
    ],
  },
}
