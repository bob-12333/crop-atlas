"use strict";

/**
 * CropAtlasI18n — Dual-Axis Language (EN / TH) & Vocabulary Mode (Simple / Detailed)
 * Designed for farmers with varying literacy, vocabulary, and language backgrounds.
 */

(function (global) {
  const LANG_KEY = "cropAtlasLang_v1";
  const VOCAB_KEY = "cropAtlasVocabMode_v1";

  let currentLang = (() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "th" || saved === "en") return saved;
    } catch {}
    return "en";
  })();

  let currentVocab = (() => {
    try {
      const saved = localStorage.getItem(VOCAB_KEY);
      if (saved === "detailed" || saved === "simple") return saved;
    } catch {}
    return "simple";
  })();

  const listeners = new Set();

  // Localized common names for starter & popular crops
  const CROP_NAMES_TH = {
    "Oryza sativa": "ข้าว",
    "Zea mays": "ข้าวโพด",
    "Triticum aestivum": "ข้าวสาลี",
    "Solanum tuberosum": "มันฝรั่ง",
    "Glycine max": "ถั่วเหลือง",
    "Coffea arabica": "กาแฟอาราบิก้า",
    "Manihot esculenta": "มันสำปะหลัง",
    "Helianthus annuus": "ทานตะวัน",
    "Saccharum officinarum": "อ้อย",
    "Mangifera indica": "มะม่วง",
    "Durio zibethinus": "ทุเรียน",
    "Cocos nucifera": "มะพร้าว",
    "Ananas comosus": "สับปะรด",
    "Carica papaya": "มะละกอ",
    "Arachis hypogaea": "ถั่วลิสง",
    "Vigna radiata": "ถั่วเขียว",
    "Vigna unguiculata": "ถั่วพุ่ม",
    "Phaseolus vulgaris": "ถั่วแขก",
    "Citrullus lanatus": "แตงโม",
    "Cucumis sativus": "แตงกวา",
    "Solanum lycopersicum": "มะเขือเทศ",
    "Lycopersicon esculentum": "มะเขือเทศ",
    "Solanum melongena": "มะเขือยาว",
    "Allium cepa": "หอมหัวใหญ่",
    "Allium sativum": "กระเทียม",
    "Zingiber officinale": "ขิง",
    "Ipomoea batatas": "มันเทศ",
    "Daucus carota": "แครอท",
    "Lactuca sativa": "ผักกาดหอม",
    "Abelmoschus esculentus": "กระเจี๊ยบเขียว",
    "Persea americana": "อะโวคาโด",
    "Sorghum bicolor": "ข้าวฟ่าง",
    "Theobroma cacao": "โกโก้",
    "Vitis vinifera": "องุ่น",
    "Pisum sativum": "ถั่วลันเตา",
    "Cicer arietinum": "ถั่วลูกไก่",
    "Lens culinaris": "ถั่วเลนทิล"
  };

  const MONTHS_MAP = {
    en: {
      ANN: "Whole year (average)",
      JAN: "January", FEB: "February", MAR: "March", APR: "April",
      MAY: "May", JUN: "June", JUL: "July", AUG: "August",
      SEP: "September", OCT: "October", NOV: "November", DEC: "December"
    },
    th: {
      ANN: "ตลอดทั้งปี (เฉลี่ย)",
      JAN: "มกราคม", FEB: "กุมภาพันธ์", MAR: "มีนาคม", APR: "เมษายน",
      MAY: "พฤษภาคม", JUN: "มิถุนายน", JUL: "กรกฎาคม", AUG: "สิงหาคม",
      SEP: "กันยายน", OCT: "ตุลาคม", NOV: "พฤศจิกายน", DEC: "ธันวาคม"
    }
  };

  const STRINGS = {
    en: {
      // Navigation & Header
      appTitle: "Crop Atlas",
      navHome: "Home",
      navExplorer: "Land & Checkup",
      navMapShort: "Map",
      navCheckupShort: "Checkup",
      navCrops: "Crops",
      navRotation: "Plant Next",
      navAdmin: "Admin",
      vocabSimple: "Simple",
      vocabDetailed: "Detailed",
      btnAccount: "Account",
      btnExportCsv: "Export CSV",
      menuOpen: "Open menu",

      // Home View
      homeEyebrow: "Farmer Guide",
      homeTitle: {
        simple: "Check what grows best on your land",
        detailed: "Agronomic Site Suitability & Crop Rotation Planner"
      },
      homeSubtitle: {
        simple: "Pick your farm, choose a crop, and see right away if the weather and soil fit — in plain words.",
        detailed: "Evaluate NASA POWER climate, ISRIC SoilGrids 0–5 cm estimates, and FAO EcoCrop tolerances for your plots."
      },
      btnUseMyLocation: "Use My GPS Location",
      btnPickOnMap: "Pick on Map",
      btnViewCheckup: "See Results ➔",

      cardLandEyebrow: "Step 1",
      cardLandTitle: "Check My Land",
      cardLandDesc: {
        simple: "Tap your farm on the map, search your village/town, or use your phone's GPS.",
        detailed: "Select any coordinate on the 3D globe, search via Open-Meteo/OSM, or capture GPS coordinates."
      },

      cardCropEyebrow: "Step 2",
      cardCropTitle: "Pick a Crop",
      cardCropDesc: {
        simple: "Choose from popular farm crops or search over 2,000 plants to see if they fit your weather.",
        detailed: "Screen 2,000+ FAO EcoCrop species against site temperature, rainfall, and surface soil pH."
      },
      btnBrowseCrops: "Browse All Crops",

      cardRotateEyebrow: "Step 3",
      cardRotateTitle: "What to Plant Next?",
      cardRotateDesc: {
        simple: "Tell us what you grew last season. We will suggest fresh crops and warn against repeating the same plant family.",
        detailed: "Filter next-season rotation candidates by climate, soil pH, and botanical family monoculture risk."
      },
      btnStartRotation: "Plan Next Crop",

      quickCropsTitle: "Popular Crops — Tap to Check",
      savedFieldsHomeTitle: "My Saved Fields",
      savedFieldsHomeHint: "Tap a field to check its weather, soil, and planting history.",
      noSavedFieldsYet: "You haven't saved any fields yet. Pick a place on the map and save it to find it quickly next time.",
      btnCheckField: "Check Field ➔",

      // Map & GPS
      searchPlacePlaceholder: "Search village, town, or farm…",
      gpsShort: "My GPS",
      gpsLocating: "Finding your location…",
      gpsDenied: "Could not get your GPS location. Please allow location access or search your town.",
      gpsUnsupported: "GPS is not supported in this browser. Search for your town instead.",
      myCurrentLocation: "My Current Location",
      mapHint: "Drag to move · Scroll to zoom · Tap anywhere on your land",
      mobileJumpLabel: "Tap to see results ➔",

      // Checkup Context & Verdicts
      selectedLandEyebrow: "Your Land",
      choosePlaceTitle: "Pick your land first",
      choosePlaceHint: "Tap the map, search your town, or tap My GPS.",
      chooseCropTitle: "Pick a crop to check",
      chooseCropHint: "Tap Change Crop to pick what you want to grow.",
      btnChangeCrop: "Change Crop",
      btnLearnCrop: "About This Crop",
      btnPlanNext: "What to Plant Next?",
      btnRetryClimate: "Try loading weather again",
      btnRetrySoil: "Try loading soil again",

      monthCompareLabel: {
        simple: "Check weather for:",
        detailed: "Compare temperature for:"
      },

      verdictNeedPlace: "Pick your land to start",
      verdictNeedPlaceSub: "Tap your farm on the map or use My GPS to check weather and soil.",
      verdictLoading: "Checking weather for your land…",
      verdictLoadingSub: "This only takes a few seconds.",
      verdictError: "Could not load weather right now",
      verdictErrorSub: "Tap the retry button below to try again.",
      verdictNeedCrop: "Weather is ready — now pick a crop",
      verdictNeedCropSub: "Tap Change Crop above to see if your crop fits this land.",

      verdictGood: {
        simple: "Great fit for your land!",
        detailed: "Both temperature and rainfall within preferred ranges"
      },
      verdictGoodSub: {
        simple: "Both temperature and yearly rain match what {crop} likes best.",
        detailed: "Site climate falls inside FAO EcoCrop optimal bounds for {crop}."
      },
      verdictWarn: {
        simple: "Can grow, with extra care",
        detailed: "Within tolerance; outside preferred range"
      },
      verdictWarnSub: {
        simple: "{crop} can survive here, but check heat or watering needs below.",
        detailed: "At least one climate factor is outside the optimal band though inside tolerance limits."
      },
      verdictBad: {
        simple: "Tough conditions — check limits below",
        detailed: "Outside recorded climate tolerance limits"
      },
      verdictBadSub: {
        simple: "Weather here may be too hot, cold, dry, or wet for {crop} without special help (like watering or shade).",
        detailed: "One or more site climate values fall outside recorded EcoCrop tolerance thresholds."
      },
      verdictMissing: {
        simple: "Not enough crop data",
        detailed: "Incomplete reference bounds"
      },
      verdictMissingSub: {
        simple: "We don't have full weather info for this plant yet.",
        detailed: "Reference bounds for this species are incomplete or need review."
      },

      // Gauges
      gaugeTempTitle: {
        simple: "Heat / Temperature",
        detailed: "Average Temperature"
      },
      gaugeRainTitle: {
        simple: "Yearly Rain",
        detailed: "Annual Precipitation"
      },
      gaugePhTitle: {
        simple: "Soil Acidity (pH)",
        detailed: "Surface Soil pH (0–5 cm, H₂O)"
      },
      soilFeelTitle: {
        simple: "How the Soil Feels",
        detailed: "Estimated Soil Texture (USDA 0–5 cm)"
      },
      scaleCold: "Cool",
      scaleHot: "Hot",
      scaleDry: "Dry",
      scaleWet: "Very Wet",
      scaleSour: "Sour (Acid)",
      scaleNeutral: "Balanced",
      scaleSweet: "Sweet (Alkaline)",

      statusGood: { simple: "Great fit", detailed: "Preferred range" },
      statusWarn: { simple: "Needs care", detailed: "Tolerance range" },
      statusTooCold: { simple: "Too cold", detailed: "Below min temp" },
      statusTooHot: { simple: "Too hot", detailed: "Above max temp" },
      statusTooDry: { simple: "Too dry · may need water", detailed: "Below min rainfall" },
      statusTooWet: { simple: "Very wet · needs drainage", detailed: "Above max rainfall" },
      statusTooAcid: { simple: "Too sour (acidic)", detailed: "More acidic than range" },
      statusTooAlk: { simple: "Too sweet (alkaline)", detailed: "More alkaline than range" },
      statusNoData: { simple: "Not enough data", detailed: "Data unavailable" },

      labelPreferred: "Best",
      labelTolerance: "Survival range",
      soilLoading: "Checking soil estimate…",
      soilIdle: "Pick a place on the map to see soil info.",
      soilError: "Could not load soil estimate right now.",
      soilEmpty: "No mapped soil data for this exact spot (common in cities or water). Try tapping nearby farmland.",
      soilDisclaimerSimple: "Note: This is a map estimate for the top soil. Test your own field soil before buying lots of lime or fertilizer.",
      soilDisclaimerDetailed: "ISRIC SoilGrids ~250 m mapped surface estimate (0–5 cm). Does not replace lab soil testing.",

      // Recommendations
      elseGrowsTitle: "What else grows well here?",
      elseGrowsSub: {
        simple: "Other crops that match your local heat and rain. Tap any crop to check it.",
        detailed: "Climate-screened candidates ranked by EcoCrop range match (temperature + annual rainfall)."
      },
      elseGrowsEmpty: "Pick your land on the map to see crops that fit here.",
      elseGrowsNone: "No crops matched both weather ranges here. Try picking a different planting month.",
      matchPerfect: { simple: "✓ Great weather match", detailed: "✓ Within preferred ranges" },
      matchOk: { simple: "• Can grow with care", detailed: "• Within tolerance ranges" },

      // Crop Picker View
      cropsTitle: "Pick a Crop",
      cropsSubtitle: {
        simple: "Tap any crop to check if it fits your land. Tap ★ to save your favorites.",
        detailed: "Search 2,000+ FAO EcoCrop records by common name, alias, or scientific name."
      },
      cropSearchPlaceholder: "Search crop name (e.g. rice, corn, mango)…",
      tabAll: "All",
      tabSaved: "★ Saved",
      tabRecent: "Recent",
      catAll: "All Types",
      catCereals: "🌾 Grains",
      catVegetables: "🥬 Vegetables",
      catFruits: "🍎 Fruits",
      catPulses: "🫘 Beans & Peas",
      catRoots: "🥔 Roots & Tubers",
      catBeverages: "☕ Coffee & Spices",
      noCropsMatch: "No crops found. Try a shorter or simpler word.",

      // Rotation Wizard View
      rotateTitle: "What to Plant Next?",
      rotateSubtitle: {
        simple: "Avoid planting the same crop family twice in a row to keep soil healthy and reduce pests.",
        detailed: "Screen next-season rotation candidates using climate, surface soil pH, and botanical family checks."
      },
      rotateStep1: "What grew on this land last?",
      rotateStep1Hint: "Search and tap the crops you grew before (optional).",
      rotatePrevPlaceholder: "Search previous crop (e.g. rice, cassava)…",
      rotateStep2: "When do you plan to plant & how do you water?",
      rotateMonthLabel: "Planting month",
      rotateMonthAny: "Not sure yet (whole year)",
      rotateWaterLabel: "Water source",
      waterUnknown: "Not sure",
      waterRain: "🌧️ Rain only",
      waterIrrig: "💧 Irrigation / Watering",
      rotateGoalLabel: "Main goal",
      goalExplore: "🔍 See all options",
      goalWater: "💧 Save water",
      goalSoil: "🌱 Improve soil",
      goalDiversify: "🌈 Try something new",
      btnFindNextCrops: "Show Good Next Crops",
      rotateNeedPlace: "Please pick your land on the Map first so we know your weather and soil.",
      rotateSafeFamily: {
        simple: "✓ Good rotation (different plant family)",
        detailed: "✓ Different botanical family"
      },
      rotateSameFamily: {
        simple: "⚠ Same plant family — higher pest risk",
        detailed: "⚠ Same botanical family — monoculture caution"
      },

      // Saved Field Card (src/ only)
      savedFieldSummary: "📌 Save This Field",
      fieldNamePlaceholder: "Field name (e.g. North Rice Plot)",
      fieldAreaPlaceholder: "Size (ha)",
      fieldPhPlaceholder: "Lab Soil pH (optional)",
      btnSaveField: "Save Field",
      btnFlyField: "Go to Field",
      btnDeleteField: "Delete",

      // Glossary
      glossaryTitle: "Plain-Language Farming Guide",
      btnGotIt: "Got it",

      // Crop Profile Dialog
      profileGrowGuide: "Growing Conditions",
      profileSeason: "Growing time",
      profileFamily: "Plant family",
      profileTemp: "Best temperature",
      profileRain: "Best yearly rain",
      profilePh: "Best soil acidity (pH)",
      profileSoil: "Preferred soil feel",
      daysUnit: "days"
    },

    th: {
      // Navigation & Header
      appTitle: "Crop Atlas",
      navHome: "หน้าหลัก",
      navExplorer: "แผนที่และผลตรวจ",
      navMapShort: "แผนที่",
      navCheckupShort: "ผลตรวจ",
      navCrops: "เลือกพืช",
      navRotation: "ปลูกอะไรต่อดี",
      navAdmin: "ผู้ดูแลระบบ",
      vocabSimple: "เข้าใจง่าย",
      vocabDetailed: "ข้อมูลเชิงลึก",
      btnAccount: "บัญชี",
      btnExportCsv: "ส่งออก CSV",
      menuOpen: "เปิดเมนู",

      // Home View
      homeEyebrow: "คู่มือเกษตรกร",
      homeTitle: {
        simple: "เช็กง่ายๆ ว่าที่ดินของคุณเหมาะปลูกอะไร",
        detailed: "ระบบประเมินความเหมาะสมพื้นที่และวางแผนพืชหมุนเวียน"
      },
      homeSubtitle: {
        simple: "เลือกแปลงเกษตรและพืชที่สนใจ เพื่อดูอากาศ ปริมาณฝน และดินแบบเข้าใจง่ายทันที",
        detailed: "วิเคราะห์สภาพภูมิอากาศ NASA POWER ข้อมูลดิน ISRIC SoilGrids (0–5 ซม.) และเกณฑ์พืช FAO EcoCrop"
      },
      btnUseMyLocation: "ใช้ตำแหน่ง GPS ของฉัน",
      btnPickOnMap: "เลือกบนแผนที่",
      btnViewCheckup: "ดูผลตรวจ ➔",

      cardLandEyebrow: "ขั้นที่ 1",
      cardLandTitle: "เลือกที่ดินของคุณ",
      cardLandDesc: {
        simple: "จิ้มแปลงของคุณบนแผนที่ ค้นหาชื่ออำเภอ/จังหวัด หรือกดใช้ GPS จากมือถือ",
        detailed: "เลือกพิกัดบนลูกโลก 3 มิติ ค้นหาตำแหน่ง หรือดึงพิกัด GPS ปัจจุบัน"
      },

      cardCropEyebrow: "ขั้นที่ 2",
      cardCropTitle: "เลือกพืชที่อยากปลูก",
      cardCropDesc: {
        simple: "เลือกจากพืชยอดนิยม หรือค้นหาจากพืชกว่า 2,000 ชนิด เพื่อดูว่าเหมาะกับอากาศแถวนี้ไหม",
        detailed: "ตรวจสอบความเหมาะสมของพืชกว่า 2,000 ชนิดเทียบกับอุณหภูมิ ฝน และค่า pH ดิน"
      },
      btnBrowseCrops: "ดูพืชทั้งหมด",

      cardRotateEyebrow: "ขั้นที่ 3",
      cardRotateTitle: "รอบหน้าปลูกอะไรดี?",
      cardRotateDesc: {
        simple: "บอกพืชที่เพิ่งปลูกไป เราจะช่วยแนะนำพืชหมุนเวียนและเตือนพืชตระกูลเดียวกันเพื่อลดโรคและแมลง",
        detailed: "คัดกรองพืชหมุนเวียนตามภูมิอากาศ ค่า pH ดิน และความเสี่ยงจากการปลูกพืชตระกูลเดิมซ้ำ"
      },
      btnStartRotation: "วางแผนพืชรอบหน้า",

      quickCropsTitle: "พืชยอดนิยม — แตะเพื่อเช็กทันที",
      savedFieldsHomeTitle: "แปลงที่บันทึกไว้",
      savedFieldsHomeHint: "แตะแปลงเพื่อเปิดดูสภาพอากาศ ดิน และประวัติการปลูก",
      noSavedFieldsYet: "ยังไม่มีแปลงที่บันทึกไว้ ลองเลือกตำแหน่งบนแผนที่แล้วกดบันทึกเพื่อใช้งานครั้งหน้า",
      btnCheckField: "ดูข้อมูลแปลงนี้ ➔",

      // Map & GPS
      searchPlacePlaceholder: "ค้นหาชื่อหมู่บ้าน อำเภอ หรือจังหวัด…",
      gpsShort: "GPS ฉัน",
      gpsLocating: "กำลังค้นหาตำแหน่ง GPS ของคุณ…",
      gpsDenied: "ไม่สามารถอ่านตำแหน่ง GPS ได้ กรุณาอนุญาตการเข้าถึงตำแหน่ง หรือพิมพ์ค้นหาชื่อพื้นที่แทน",
      gpsUnsupported: "เบราว์เซอร์นี้ไม่รองรับ GPS กรุณาพิมพ์ค้นหาชื่อพื้นที่แทน",
      myCurrentLocation: "ตำแหน่งปัจจุบันของฉัน",
      mapHint: "ลากเพื่อเลื่อน · ซูมเข้าออก · แตะตรงที่ดินของคุณเพื่อตรวจสภาพ",
      mobileJumpLabel: "แตะเพื่อดูผลตรวจ ➔",

      // Checkup Context & Verdicts
      selectedLandEyebrow: "พื้นที่ที่เลือก",
      choosePlaceTitle: "ยังไม่ได้เลือกพื้นที่",
      choosePlaceHint: "แตะบนแผนที่ ค้นหาชื่อพื้นที่ หรือกดปุ่ม GPS ฉัน",
      chooseCropTitle: "เลือกพืชที่ต้องการเช็ก",
      chooseCropHint: "กดปุ่มเปลี่ยนพืชด้านข้างเพื่อเลือกพืชที่สนใจ",
      btnChangeCrop: "เปลี่ยนพืช",
      btnLearnCrop: "ข้อมูลพืชนี้",
      btnPlanNext: "รอบหน้าปลูกอะไรดี?",
      btnRetryClimate: "ลองโหลดข้อมูลอากาศอีกครั้ง",
      btnRetrySoil: "ลองโหลดข้อมูลดินอีกครั้ง",

      monthCompareLabel: {
        simple: "ดูสภาพอากาศช่วง:",
        detailed: "เทียบอุณหภูมิช่วงเดือน:"
      },

      verdictNeedPlace: "เลือกพื้นที่ก่อนเพื่อเริ่มตรวจ",
      verdictNeedPlaceSub: "แตะบนแผนที่หรือกด GPS ฉัน เพื่อดูอากาศและดินในพื้นที่ของคุณ",
      verdictLoading: "กำลังดึงข้อมูลอากาศของพื้นที่นี้…",
      verdictLoadingSub: "รอสักครู่เดียวครับ",
      verdictError: "โหลดข้อมูลอากาศไม่สำเร็จ",
      verdictErrorSub: "กดปุ่มลองใหม่อีกครั้งด้านล่าง",
      verdictNeedCrop: "ได้ข้อมูลอากาศแล้ว — เลือกพืชได้เลย",
      verdictNeedCropSub: "กดปุ่ม เปลี่ยนพืช ด้านบน เพื่อดูว่าพืชที่อยากปลูกเหมาะกับที่นี่ไหม",

      verdictGood: {
        simple: "เหมาะมากสำหรับที่ดินของคุณ!",
        detailed: "อุณหภูมิและปริมาณฝนอยู่ในช่วงเหมาะสมที่สุด"
      },
      verdictGoodSub: {
        simple: "ทั้งอากาศและปริมาณฝนทั้งปีเหมาะกับ {crop} เป็นอย่างดี",
        detailed: "สภาพภูมิอากาศอยู่ในช่วงค่าเหมาะสมที่สุด (Optimal) ของ FAO EcoCrop สำหรับ {crop}"
      },
      verdictWarn: {
        simple: "ปลูกได้ แต่ต้องดูแลเพิ่ม",
        detailed: "อยู่ในช่วงทนได้ แต่นอกช่วงเหมาะสมที่สุด"
      },
      verdictWarnSub: {
        simple: "{crop} พอปลูกที่นี่ได้ แต่ควรดูเรื่องความร้อนหรือการให้น้ำเพิ่มเติมด้านล่าง",
        detailed: "มีปัจจัยภูมิอากาศอย่างน้อย 1 อย่างที่อยู่นอกช่วงเหมาะสมที่สุด แต่ยังอยู่ในช่วงทนทาน"
      },
      verdictBad: {
        simple: "สภาพอากาศค่อนข้างท้าทาย — ควรเช็กข้อจำกัด",
        detailed: "อยู่นอกช่วงความทนทานด้านภูมิอากาศ"
      },
      verdictBadSub: {
        simple: "อากาศหรือฝนแถวนี้อาจจะร้อน เย็น แห้ง หรือแฉะเกินไปสำหรับ {crop} หากไม่ช่วยรดน้ำหรือพรางแสง",
        detailed: "ค่าภูมิอากาศอย่างน้อย 1 รายการอยู่นอกขอบเขตความทนทานในฐานข้อมูล EcoCrop"
      },
      verdictMissing: {
        simple: "ข้อมูลพืชยังไม่ครบ",
        detailed: "ช่วงอ้างอิงข้อมูลไม่สมบูรณ์"
      },
      verdictMissingSub: {
        simple: "ยังไม่มีข้อมูลอากาศอ้างอิงครบถ้วนสำหรับพืชชนิดนี้",
        detailed: "ฐานข้อมูลไม่มีค่าขอบเขตอุณหภูมิหรือฝนที่ครบถ้วนสำหรับพืชชนิดนี้"
      },

      // Gauges
      gaugeTempTitle: {
        simple: "ความร้อน / อุณหภูมิ",
        detailed: "อุณหภูมิเฉลี่ย"
      },
      gaugeRainTitle: {
        simple: "ปริมาณฝนทั้งปี",
        detailed: "ปริมาณน้ำฝนเฉลี่ยรายปี"
      },
      gaugePhTitle: {
        simple: "ความเป็นกรด-ด่างของดิน (pH)",
        detailed: "ค่า pH ดินผิวหน้า (0–5 ซม., H₂O)"
      },
      soilFeelTitle: {
        simple: "ลักษณะเนื้อดิน",
        detailed: "เนื้อดินโดยประมาณ (USDA 0–5 ซม.)"
      },
      scaleCold: "เย็น",
      scaleHot: "ร้อน",
      scaleDry: "แห้ง",
      scaleWet: "ฝนชุก",
      scaleSour: "ดินเปรี้ยว (กรด)",
      scaleNeutral: "เป็นกลาง",
      scaleSweet: "ดินด่าง",

      statusGood: { simple: "เหมาะมาก", detailed: "ช่วงเหมาะสมที่สุด" },
      statusWarn: { simple: "ต้องดูแลเพิ่ม", detailed: "ช่วงทนทานได้" },
      statusTooCold: { simple: "เย็นเกินไป", detailed: "ต่ำกว่าอุณหภูมิต่ำสุด" },
      statusTooHot: { simple: "ร้อนเกินไป", detailed: "สูงกว่าอุณหภูมิสูงสุด" },
      statusTooDry: { simple: "ฝนน้อย · อาจต้องรดน้ำเพิ่ม", detailed: "ต่ำกว่าฝนขั้นต่ำ" },
      statusTooWet: { simple: "ฝนชุก · ต้องระบายน้ำดี", detailed: "สูงกว่าฝนสูงสุด" },
      statusTooAcid: { simple: "ดินเปรี้ยวเกินไป", detailed: "เป็นกรดกว่าช่วงที่พืชทนได้" },
      statusTooAlk: { simple: "ดินด่างเกินไป", detailed: "เป็นด่างกว่าช่วงที่พืชทนได้" },
      statusNoData: { simple: "ไม่มีข้อมูลพอ", detailed: "ไม่มีข้อมูล" },

      labelPreferred: "ช่วงที่ชอบ",
      labelTolerance: "ช่วงที่ทนได้",
      soilLoading: "กำลังประเมินข้อมูลดิน…",
      soilIdle: "เลือกพื้นที่บนแผนที่เพื่อดูข้อมูลดิน",
      soilError: "โหลดข้อมูลดินไม่สำเร็จในขณะนี้",
      soilEmpty: "ไม่มีข้อมูลแผนที่ดินตรงจุดนี้ (มักเกิดในเขตเมืองหรือแหล่งน้ำ) ลองแตะพื้นที่เกษตรใกล้เคียง",
      soilDisclaimerSimple: "หมายเหตุ: ข้อมูลนี้เป็นการประเมินจากแผนที่ผิวดิน ควรตรวจดินจริงในแปลงก่อนใส่ปูนขาวหรือปุ๋ยจำนวนมาก",
      soilDisclaimerDetailed: "ค่าประเมินจาก ISRIC SoilGrids ความละเอียด ~250 ม. (ชั้นผิวดิน 0–5 ซม.) ไม่สามารถแทนการตรวจดินในห้องปฏิบัติการได้",

      // Recommendations
      elseGrowsTitle: "พืชอื่นที่น่าปลูกแถวนี้",
      elseGrowsSub: {
        simple: "พืชอื่นๆ ที่เหมาะกับความร้อนและปริมาณฝนของที่นี่ แตะเพื่อดูรายละเอียด",
        detailed: "รายชื่อพืชที่ผ่านเกณฑ์อุณหภูมิและปริมาณฝนรายปีจากฐานข้อมูล EcoCrop"
      },
      elseGrowsEmpty: "เลือกพื้นที่บนแผนที่เพื่อดูพืชที่แนะนำ",
      elseGrowsNone: "ไม่พบพืชที่ตรงเกณฑ์ทั้งอุณหภูมิและฝน ลองเปลี่ยนช่วงเดือนที่ปลูก",
      matchPerfect: { simple: "✓ อากาศและฝนเหมาะมาก", detailed: "✓ อยู่ในช่วงเหมาะสมที่สุด" },
      matchOk: { simple: "• ปลูกได้แต่ต้องดูแลเพิ่ม", detailed: "• อยู่ในช่วงทนทาน" },

      // Crop Picker View
      cropsTitle: "เลือกพืชที่สนใจ",
      cropsSubtitle: {
        simple: "แตะพืชที่อยากเช็กกับที่ดินของคุณ กด ★ เพื่อบันทึกพืชที่ใช้บ่อย",
        detailed: "ค้นหาพืชกว่า 2,000 ชนิดจาก FAO EcoCrop ด้วยชื่อสามัญหรือชื่อวิทยาศาสตร์"
      },
      cropSearchPlaceholder: "พิมพ์ชื่อพืช (เช่น ข้าว, ข้าวโพด, มะม่วง, rice)…",
      tabAll: "ทั้งหมด",
      tabSaved: "★ ที่บันทึก",
      tabRecent: "ดูล่าสุด",
      catAll: "ทุกประเภท",
      catCereals: "🌾 ธัญพืช/ข้าว",
      catVegetables: "🥬 ผัก",
      catFruits: "🍎 ผลไม้",
      catPulses: "🫘 ถั่วต่างๆ",
      catRoots: "🥔 พืชหัว/มัน",
      catBeverages: "☕ กาแฟ/เครื่องเทศ",
      noCropsMatch: "ไม่พบพืชที่ค้นหา ลองพิมพ์คำที่สั้นลง",

      // Rotation Wizard View
      rotateTitle: "รอบหน้าปลูกอะไรดี?",
      rotateSubtitle: {
        simple: "หลีกเลี่ยงการปลูกพืชตระกูลเดิมซ้ำๆ เพื่อบำรุงดินและลดโรคแมลงสะสม",
        detailed: "คัดกรองพืชหมุนเวียนรอบถัดไปตามภูมิอากาศ ค่า pH ดิน และวงศ์พฤกษศาสตร์"
      },
      rotateStep1: "รอบที่แล้วปลูกอะไรในแปลงนี้?",
      rotateStep1Hint: "ค้นหาและแตะเลือกพืชที่เคยปลูก (ไม่บังคับ)",
      rotatePrevPlaceholder: "ค้นหาพืชเดิม (เช่น ข้าว, มันสำปะหลัง, rice)…",
      rotateStep2: "วางแผนปลูกเดือนไหน และใช้น้ำแบบใด?",
      rotateMonthLabel: "เดือนที่จะปลูก",
      rotateMonthAny: "ยังไม่แน่ใจ (ดูเฉลี่ยทั้งปี)",
      rotateWaterLabel: "แหล่งน้ำ",
      waterUnknown: "ยังไม่แน่ใจ",
      waterRain: "🌧️ อาศัยน้ำฝน",
      waterIrrig: "💧 มีระบบน้ำ/ชลประทาน",
      rotateGoalLabel: "เป้าหมายหลัก",
      goalExplore: "🔍 ดูตัวเลือกทั้งหมด",
      goalWater: "💧 ประหยัดน้ำ",
      goalSoil: "🌱 บำรุงดิน",
      goalDiversify: "🌈 ลองปลูกพืชใหม่",
      btnFindNextCrops: "ดูพืชที่เหมาะปลูกต่อ",
      rotateNeedPlace: "กรุณาเลือกที่ดินของคุณบนแผนที่ก่อน เพื่อให้ระบบตรวจสภาพอากาศและดิน",
      rotateSafeFamily: {
        simple: "✓ หมุนเวียนได้ดี (คนละตระกูลพืช)",
        detailed: "✓ คนละวงศ์พฤกษศาสตร์"
      },
      rotateSameFamily: {
        simple: "⚠ พืชตระกูลเดียวกัน — เสี่ยงโรค/แมลงสะสม",
        detailed: "⚠ วงศ์พฤกษศาสตร์เดียวกัน — ควรระวังการปลูกซ้ำ"
      },

      // Saved Field Card
      savedFieldSummary: "📌 บันทึกแปลงนี้ไว้ใช้ครั้งหน้า",
      fieldNamePlaceholder: "ชื่อแปลง (เช่น นาข้าวแปลงเหนือ)",
      fieldAreaPlaceholder: "พื้นที่ (เฮกตาร์)",
      fieldPhPlaceholder: "ค่า pH จากผลตรวจดิน (ถ้ามี)",
      btnSaveField: "บันทึกแปลง",
      btnFlyField: "ไปที่แปลงนี้",
      btnDeleteField: "ลบแปลง",

      // Glossary
      glossaryTitle: "อธิบายคำศัพท์เกษตรแบบเข้าใจง่าย",
      btnGotIt: "เข้าใจแล้ว",

      // Crop Profile Dialog
      profileGrowGuide: "สภาพแวดล้อมที่พืชชอบ",
      profileSeason: "อายุเก็บเกี่ยว",
      profileFamily: "ตระกูลพืช",
      profileTemp: "อุณหภูมิที่ชอบ",
      profileRain: "ปริมาณฝนที่ชอบ",
      profilePh: "ค่า pH ดินที่ชอบ",
      profileSoil: "ลักษณะดินที่ชอบ",
      daysUnit: "วัน"
    }
  };

  const GLOSSARY = {
    en: {
      ph: {
        title: "🪨 What is Soil Acidity (pH)?",
        body: "Soil pH tells you how 'sour' (acidic) or 'sweet' (alkaline) your soil is on a scale from 0 to 14. Most crops love balanced soil between 6.0 and 7.0 because roots can easily drink up nutrients.",
        example: "💡 Farming tip: If soil is too sour (below 5.5), plants struggle to absorb fertilizer. Adding agricultural lime often helps raise pH."
      },
      texture: {
        title: "✋ What is Soil Feel (Texture)?",
        body: "Soil is a mix of Sand (big gritty grains), Silt (smooth flour-like grains), and Clay (tiny sticky grains). This mix decides how fast rainwater drains or stays near roots.",
        example: "💡 Farming tip: Sandy soil drains fast and dries quickly. Clay soil holds lots of water but can get waterlogged. Loam is the balanced middle."
      },
      temperature: {
        title: "🌡️ How Temperature Affects Crops",
        body: "Every crop has a comfort zone. In the green 'Best' zone, plants grow fast and healthy. Outside that zone, extreme heat can wilt flowers and cold weather slows growth.",
        example: "💡 Farming tip: Use the month selector to check the temperature during your exact planting season, not just the yearly average."
      },
      rainfall: {
        title: "🌧️ What is Yearly Rain (mm)?",
        body: "Yearly rain measures how deep the rainwater would stand if none soaked into the ground. 1,000 mm = 1 meter of rain over a full year.",
        example: "💡 Farming tip: If your land is drier than a crop likes, you can still grow it if you have irrigation, ponds, or drip watering."
      },
      family: {
        title: "🔄 Why Does 'Plant Family' Matter?",
        body: "Just like human relatives, related plants (for example, Tomato, Potato, and Eggplant) share the same pests and diseases and pull the same nutrients from the soil.",
        example: "💡 Farming tip: Planting a different family next season (like Beans after Rice or Corn) breaks pest cycles and keeps soil fertile."
      }
    },
    th: {
      ph: {
        title: "🪨 ค่า pH ดิน (ดินเปรี้ยว-ดินด่าง) คืออะไร?",
        body: "ค่า pH บอกว่าดินของคุณ 'เปรี้ยว' (เป็นกรด) หรือ 'เป็นด่าง' บนสเกล 0 ถึง 14 พืชส่วนใหญ่ชอบดินที่เป็นกลางราว 6.0–7.0 เพราะรากจะดูดปุ๋ยและธาตุอาหารได้ดีที่สุด",
        example: "💡 เคล็ดลับเกษตรกร: ถ้าดินเปรี้ยวจัด (ต่ำกว่า 5.5) พืชจะกินปุ๋ยไม่ค่อยได้ การใส่ปูนขาวหรือโดโลไมท์ช่วยลดความเปรี้ยวของดินได้"
      },
      texture: {
        title: "✋ เนื้อดิน (ดินทราย / ดินร่วน / ดินเหนียว) สำคัญอย่างไร?",
        body: "ดินประกอบด้วยเม็ดทราย (หยาบ ระบายน้ำไว), ทรายแป้ง (เนียนนุ่ม), และดินเหนียว (ละเอียด อุ้มน้ำดี) สัดส่วนนี้บอกว่าแปลงของคุณอุ้มน้ำหรือแห้งไวแค่ไหน",
        example: "💡 เคล็ดลับเกษตรกร: ดินทรายน้ำซึมไวต้องรดน้ำบ่อย ดินเหนียวอุ้มน้ำดีแต่ระวังน้ำขัง ส่วนดินร่วนคือดินที่สมดุลและปลูกพืชได้หลากหลายที่สุด"
      },
      temperature: {
        title: "🌡️ อุณหภูมิมีผลต่อพืชอย่างไร?",
        body: "พืชแต่ละชนิดมีช่วงอากาศที่ชอบ ในแถบสีเขียวพืชจะโตไวและติดผลดี ถ้าร้อนเกินไปดอกอาจร่วงหรือใบไหม้ ถ้าเย็นเกินไปพืชจะโตช้า",
        example: "💡 เคล็ดลับเกษตรกร: ลองกดเลือกเดือนที่จะเริ่มปลูก เพื่อเช็กอากาศในช่วงนั้นโดยเฉพาะ แทนที่จะดูแค่ค่าเฉลี่ยทั้งปี"
      },
      rainfall: {
        title: "🌧️ ปริมาณฝนทั้งปี (มม.) ดูอย่างไร?",
        body: "ปริมาณฝนวัดเป็นมิลลิเมตรต่อปี เช่น 1,000 มม. หมายถึงฝนที่ตกรวมกันตลอดปีสูงเท่ากับ 1 เมตร (ประมาณระดับเอว)",
        example: "💡 เคล็ดลับเกษตรกร: ถ้าฝนในพื้นที่น้อยกว่าที่พืชชอบ คุณยังปลูกได้หากมีแหล่งน้ำ สระเก็บน้ำ หรือระบบน้ำหยดช่วยเสริม"
      },
      family: {
        title: "🔄 ทำไมต้องดู 'ตระกูลพืช' ตอนปลูกหมุนเวียน?",
        body: "พืชที่อยู่ตระกูลเดียวกัน (เช่น มะเขือเทศ มันฝรั่ง มะเขือยาว หรือ ข้าว กับ ข้าวโพด) มักมีโรคและแมลงศัตรูพืชชุดเดียวกัน และแย่งธาตุอาหารชนิดเดียวกันจากดิน",
        example: "💡 เคล็ดลับเกษตรกร: สลับไปปลูกพืชคนละตระกูลในรอบถัดไป (เช่น ปลูกถั่วหลังข้าวหรือข้าวโพด) จะช่วยตัดวงจรโรคแมลงและบำรุงดิน"
      }
    }
  };

  function resolveEntry(lang, key) {
    const dict = STRINGS[lang] || STRINGS.en;
    const entry = dict[key] !== undefined ? dict[key] : STRINGS.en[key];
    if (entry && typeof entry === "object") {
      return entry[currentVocab] || entry.simple || entry.detailed || key;
    }
    return entry !== undefined ? entry : key;
  }

  function t(key, params = null) {
    let text = String(resolveEntry(currentLang, key));
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v ?? ""));
      }
    }
    return text;
  }

  function getMonthLabel(code) {
    const map = MONTHS_MAP[currentLang] || MONTHS_MAP.en;
    return map[code] || code;
  }

  function translateCropName(crop) {
    if (!crop) return "";
    if (currentLang === "th" && crop.scientific && CROP_NAMES_TH[crop.scientific]) {
      return CROP_NAMES_TH[crop.scientific];
    }
    return crop.name || crop.scientific || "";
  }

  function describeSoilPh(ph) {
    if (!Number.isFinite(ph)) {
      return currentLang === "th"
        ? { label: "ไม่ทราบค่า", advice: "ยังไม่มีข้อมูลค่า pH ของดิน" }
        : { label: "Unknown", advice: "No soil acidity estimate available." };
    }
    if (currentLang === "th") {
      if (ph < 5.0) return { label: "ดินเปรี้ยวจัด (กรดจัด)", advice: "รากพืชอาจดูดปุ๋ยได้ยาก ควรตรวจดินและปรับสภาพด้วยปูนขาว" };
      if (ph < 6.0) return { label: "ดินเปรี้ยวอ่อน (กรดอ่อน)", advice: "เหมาะกับพืชหลายชนิด เช่น ข้าว มันสำปะหลัง หรือกาแฟ" };
      if (ph <= 7.3) return { label: "ดินเป็นกลาง (สมดุลดี)", advice: "เป็นช่วงที่พืชส่วนใหญ่ดูดซึมธาตุอาหารได้ดีที่สุด" };
      if (ph <= 8.0) return { label: "ดินด่างอ่อน", advice: "เหมาะกับพืชบางชนิด ควรเพิ่มอินทรียวัตถุช่วยปรับสมดุล" };
      return { label: "ดินด่างจัด", advice: "พืชหลายชนิดอาจขาดธาตุเหล็กและสังกะสี ควรปรึกษาเจ้าหน้าที่เกษตร" };
    }
    if (ph < 5.0) return { label: "Very Sour (Strongly Acidic)", advice: "Roots may struggle to absorb fertilizer. Consider a soil test and liming." };
    if (ph < 6.0) return { label: "Slightly Sour (Mildly Acidic)", advice: "Good for many tropical crops like rice, cassava, and coffee." };
    if (ph <= 7.3) return { label: "Balanced (Neutral)", advice: "Sweet spot where most crops easily absorb soil nutrients." };
    if (ph <= 8.0) return { label: "Slightly Sweet (Mildly Alkaline)", advice: "Works for many crops; compost/organic matter helps balance nutrients." };
    return { label: "Very Alkaline", advice: "Some crops may show yellowing from low iron. Local soil testing is advised." };
  }

  function describeSoilTexture(usdaClass) {
    const key = String(usdaClass || "").trim().toLowerCase();
    const table = {
      en: {
        "clay": { feel: "Heavy & Sticky (Clay)", water: "Holds lots of water · drains slowly", icon: "🧱" },
        "silty clay": { feel: "Heavy & Smooth (Silty Clay)", water: "Holds lots of water · watch for puddles", icon: "🧱" },
        "sandy clay": { feel: "Firm & Slightly Gritty", water: "Holds water well · moderate drainage", icon: "🧱" },
        "clay loam": { feel: "Rich & Holds Water (Clay Loam)", water: "Fertile · keeps moisture well", icon: "🌱" },
        "silty clay loam": { feel: "Rich & Smooth (Silty Clay Loam)", water: "Fertile · holds moisture well", icon: "🌱" },
        "sandy clay loam": { feel: "Balanced & Firm", water: "Good mix of drainage and moisture", icon: "🌱" },
        "loam": { feel: "Balanced & Crumbly (Loam)", water: "Ideal mix · holds moisture & drains well", icon: "✨" },
        "silt loam": { feel: "Soft & Flour-like (Silt Loam)", water: "Easy to work · holds moisture nicely", icon: "✨" },
        "silt": { feel: "Very Smooth & Fine (Silt)", water: "Holds water · can crust when dry", icon: "✨" },
        "sandy loam": { feel: "Light & Loose (Sandy Loam)", water: "Drains fast · easy to plow, water more often", icon: "🏖️" },
        "loamy sand": { feel: "Very Light & Gritty", water: "Dries out quickly · needs regular watering", icon: "🏖️" },
        "sand": { feel: "Sandy & Loose (Sand)", water: "Water passes straight through · dries very fast", icon: "🏖️" }
      },
      th: {
        "clay": { feel: "ดินเหนียว (เนื้อแน่น อุ้มน้ำมาก)", water: "เก็บน้ำได้ดีมาก · ระบายน้ำช้า ระวังน้ำขัง", icon: "🧱" },
        "silty clay": { feel: "ดินเหนียวปนทรายแป้ง", water: "อุ้มน้ำมาก · ควรทำร่องระบายน้ำ", icon: "🧱" },
        "sandy clay": { feel: "ดินเหนียวปนทราย", water: "อุ้มน้ำได้ดี · ระบายน้ำปานกลาง", icon: "🧱" },
        "clay loam": { feel: "ดินร่วนเหนียว (อุดมสมบูรณ์ อุ้มน้ำดี)", water: "เก็บความชื้นได้ดี เหมาะกับพืชหลากหลาย", icon: "🌱" },
        "silty clay loam": { feel: "ดินร่วนเหนียวปนทรายแป้ง", water: "เนื้อเนียน เก็บความชื้นได้ดี", icon: "🌱" },
        "sandy clay loam": { feel: "ดินร่วนเหนียวปนทราย", water: "สมดุลดี ทั้งอุ้มน้ำและระบายน้ำ", icon: "🌱" },
        "loam": { feel: "ดินร่วน (เนื้อสมดุล ปลูกง่าย)", water: "ดีที่สุด · อุ้มน้ำพอดีและระบายน้ำได้ดี", icon: "✨" },
        "silt loam": { feel: "ดินร่วนปนทรายแป้ง (นุ่ม ร่วนซุย)", water: "ไถพรวนง่าย เก็บความชื้นได้ดี", icon: "✨" },
        "silt": { feel: "ดินทรายแป้ง (เนื้อละเอียด)", water: "อุ้มน้ำได้ดี แต่อาจจับตัวเป็นแผ่นเมื่อแห้ง", icon: "✨" },
        "sandy loam": { feel: "ดินร่วนปนทราย (โปร่ง ระบายน้ำไว)", water: "ไถง่าย น้ำซึมไว ควรรดน้ำสม่ำเสมอ", icon: "🏖️" },
        "loamy sand": { feel: "ดินทรายปนร่วน (แห้งไว)", water: "ระบายน้ำเร็วมาก ต้องดูแลเรื่องน้ำและปุ๋ยคอก", icon: "🏖️" },
        "sand": { feel: "ดินทราย (หยาบ น้ำซึมผ่านไว)", water: "เก็บน้ำไม่อยู่ ควรเติมปุ๋ยหมัก/อินทรียวัตถุ", icon: "🏖️" }
      }
    };
    const langTable = table[currentLang] || table.en;
    return langTable[key] || {
      feel: usdaClass || (currentLang === "th" ? "ไม่ทราบเนื้อดิน" : "Unknown soil feel"),
      water: currentLang === "th" ? "ใช้ผลตรวจดินจริงเพื่อความแม่นยำ" : "Test local soil for exact drainage",
      icon: "🪨"
    };
  }

  function getGlossaryEntry(termKey) {
    const langSet = GLOSSARY[currentLang] || GLOSSARY.en;
    return langSet[termKey] || GLOSSARY.en.ph;
  }

  function applyStaticTranslations(root = document) {
    if (!root) return;
    document.documentElement.lang = currentLang;
    document.body.dataset.vocab = currentVocab;
    document.body.dataset.lang = currentLang;

    root.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });

    root.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) el.setAttribute("placeholder", t(key));
    });

    root.querySelectorAll("[data-i18n-title]").forEach(el => {
      const key = el.getAttribute("data-i18n-title");
      if (key) el.setAttribute("title", t(key));
    });

    // Update toggle button active states
    root.querySelectorAll("[data-set-lang]").forEach(btn => {
      const isAct = btn.getAttribute("data-set-lang") === currentLang;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-pressed", String(isAct));
    });

    root.querySelectorAll("[data-set-vocab]").forEach(btn => {
      const isAct = btn.getAttribute("data-set-vocab") === currentVocab;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-pressed", String(isAct));
    });
  }

  function notify() {
    applyStaticTranslations(document);
    for (const fn of listeners) {
      try { fn({ lang: currentLang, vocab: currentVocab }); } catch {}
    }
  }

  global.CropAtlasI18n = {
    getLang: () => currentLang,
    setLang(lang) {
      if (lang !== "en" && lang !== "th") return;
      if (currentLang === lang) return;
      currentLang = lang;
      try { localStorage.setItem(LANG_KEY, lang); } catch {}
      notify();
    },
    getVocabMode: () => currentVocab,
    setVocabMode(mode) {
      if (mode !== "simple" && mode !== "detailed") return;
      if (currentVocab === mode) return;
      currentVocab = mode;
      try { localStorage.setItem(VOCAB_KEY, mode); } catch {}
      notify();
    },
    isDetailed: () => currentVocab === "detailed",
    t,
    getMonthLabel,
    translateCropName,
    describeSoilPh,
    describeSoilTexture,
    getGlossaryEntry,
    applyStaticTranslations,
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
})(window);
