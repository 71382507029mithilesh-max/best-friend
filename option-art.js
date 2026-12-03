/**
 * Cartoon Option Illustration Engine
 * Matches option text (including custom user-typed words like "Cat", "Pizza", etc.)
 * to crisp, joyful cartoon SVG illustrations.
 */
(function () {
  function svgWrap(bg, inner) {
    return (
      '<svg viewBox="0 0 64 64" width="64" height="64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="2" y="2" width="60" height="60" rx="16" fill="' + bg + '"/>' +
      inner +
      "</svg>"
    );
  }

  const ART = {
    cat: svgWrap(
      "#FFE8D6",
      '<path d="M16 25 L19 11 L29 19 Q32 18 35 19 L45 11 L48 25 Q53 31 51 40 Q49 51 32 51 Q15 51 13 40 Q11 31 16 25 Z" fill="#FFA94D" stroke="#4A2C2A" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M19 23 L21 15 L26 20 Z" fill="#FFC9DE"/>' +
      '<path d="M45 23 L43 15 L38 20 Z" fill="#FFC9DE"/>' +
      '<circle cx="25" cy="34" r="3" fill="#4A2C2A"/>' +
      '<circle cx="39" cy="34" r="3" fill="#4A2C2A"/>' +
      '<circle cx="26" cy="33" r="1" fill="#FFF"/>' +
      '<circle cx="40" cy="33" r="1" fill="#FFF"/>' +
      '<polygon points="32,37 29.5,40 34.5,40" fill="#FF6B8B"/>' +
      '<path d="M27 42 Q32 45 37 42" fill="none" stroke="#4A2C2A" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M10 34 L19 35 M10 39 L19 38 M54 34 L45 35 M54 39 L45 38" stroke="#4A2C2A" stroke-width="2" stroke-linecap="round"/>'
    ),

    dog: svgWrap(
      "#E7F5FF",
      '<ellipse cx="15" cy="30" rx="6" ry="12" transform="rotate(14 15 30)" fill="#A06B43" stroke="#3D2618" stroke-width="2.2"/>' +
      '<ellipse cx="49" cy="30" rx="6" ry="12" transform="rotate(-14 49 30)" fill="#A06B43" stroke="#3D2618" stroke-width="2.2"/>' +
      '<circle cx="32" cy="34" r="17" fill="#E6B88A" stroke="#3D2618" stroke-width="2.4"/>' +
      '<ellipse cx="32" cy="40" rx="9" ry="7" fill="#FFF3E0"/>' +
      '<circle cx="25.5" cy="30" r="2.8" fill="#3D2618"/>' +
      '<circle cx="38.5" cy="30" r="2.8" fill="#3D2618"/>' +
      '<ellipse cx="32" cy="37" rx="3.8" ry="2.6" fill="#3D2618"/>' +
      '<path d="M28 42 Q32 46 36 42" fill="none" stroke="#3D2618" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M30 43.5 Q32 49 34 43.5" fill="#FF758F"/>'
    ),

    movie: svgWrap(
      "#EDE9FE",
      '<rect x="13" y="25" width="38" height="26" rx="5" fill="#4C1D95" stroke="#2E1065" stroke-width="2.4"/>' +
      '<rect x="13" y="16" width="38" height="10" rx="3" transform="rotate(-8 13 25)" fill="#FF5C7C" stroke="#2E1065" stroke-width="2.2"/>' +
      '<path d="M20 16 L24 24 M30 15 L34 23 M40 14 L44 22" stroke="#FFF" stroke-width="3" stroke-linecap="round"/>' +
      '<polygon points="28,33 28,45 39,39" fill="#FFD166"/>'
    ),

    go_out: svgWrap(
      "#DCFCE7",
      '<circle cx="48" cy="17" r="7" fill="#FFD166"/>' +
      '<path d="M10 48 Q32 38 54 48 L54 55 L10 55 Z" fill="#4ADE80"/>' +
      '<rect x="20" y="31" width="5" height="15" rx="2" fill="#92400E"/>' +
      '<circle cx="22.5" cy="25" r="10" fill="#10B981" stroke="#065F46" stroke-width="2"/>' +
      '<path d="M34 45 L42 38 L48 45" fill="none" stroke="#FF5C7C" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="41" cy="33" r="4" fill="#FF5C7C"/>'
    ),

    sleep: svgWrap(
      "#E0E7FF",
      '<path d="M38 14 A16 16 0 1 0 50 40 A12 12 0 1 1 38 14 Z" fill="#FFD166" stroke="#B45309" stroke-width="2"/>' +
      '<rect x="12" y="38" width="40" height="14" rx="7" fill="#FFFFFF" stroke="#6366F1" stroke-width="2.2"/>' +
      '<path d="M21 44 Q24 46 27 44 M35 44 Q38 46 41 44" fill="none" stroke="#4338CA" stroke-width="2" stroke-linecap="round"/>' +
      '<text x="41" y="24" font-family="Comic Sans MS, Fredoka, sans-serif" font-weight="700" font-size="11" fill="#6366F1">Z</text>' +
      '<text x="48" y="18" font-family="Comic Sans MS, Fredoka, sans-serif" font-weight="700" font-size="8.5" fill="#6366F1">z</text>'
    ),

    pizza: svgWrap(
      "#FFF3BF",
      '<path d="M14 18 Q32 10 50 18 L32 54 Z" fill="#FFD43B" stroke="#9C4221" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M12 18 Q32 9 52 18" fill="none" stroke="#E07A2E" stroke-width="6.5" stroke-linecap="round"/>' +
      '<circle cx="28" cy="28" r="4" fill="#FA5252"/>' +
      '<circle cx="38" cy="31" r="3.6" fill="#FA5252"/>' +
      '<circle cx="31" cy="40" r="3.4" fill="#FA5252"/>' +
      '<circle cx="24" cy="34" r="1.8" fill="#2F9E44"/>'
    ),

    chips: svgWrap(
      "#FFE3E3",
      '<rect x="17" y="14" width="30" height="38" rx="6" fill="#FF6B6B" stroke="#7F1D1D" stroke-width="2.4"/>' +
      '<rect x="17" y="24" width="30" height="16" fill="#FFD43B"/>' +
      '<ellipse cx="32" cy="32" rx="8" ry="5.5" fill="#F59F00" stroke="#7F1D1D" stroke-width="1.8"/>' +
      '<path d="M17 14 L22 10 L27 14 L32 10 L37 14 L42 10 L47 14" fill="none" stroke="#7F1D1D" stroke-width="2" stroke-linejoin="round"/>'
    ),

    chocolate: svgWrap(
      "#F3E8FF",
      '<rect x="17" y="12" width="30" height="40" rx="5" fill="#6F4E37" stroke="#3E2723" stroke-width="2.4"/>' +
      '<path d="M27 12 L27 32 M37 12 L37 32 M17 22 L47 22" stroke="#3E2723" stroke-width="2"/>' +
      '<path d="M16 32 L48 27 L48 52 L16 52 Z" fill="#FF5C7C" stroke="#881337" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="26" cy="42" r="2.2" fill="#FFF"/>' +
      '<circle cx="37" cy="40" r="2.2" fill="#FFF"/>'
    ),

    beach: svgWrap(
      "#E0F2FE",
      '<circle cx="48" cy="16" r="7" fill="#FFD43B"/>' +
      '<path d="M8 42 Q20 38 32 42 Q44 46 56 42 L56 56 L8 56 Z" fill="#38BDF8"/>' +
      '<path d="M8 48 Q26 42 56 50 L56 58 L8 58 Z" fill="#FDE68A"/>' +
      '<path d="M23 47 Q25 32 21 21" fill="none" stroke="#92400E" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M21 21 Q12 19 10 26 Q16 24 21 21 Z M21 21 Q22 12 31 15 Q26 19 21 21 Z M21 21 Q31 21 32 28 Q26 25 21 21 Z" fill="#10B981" stroke="#065F46" stroke-width="1.5"/>'
    ),

    mountains: svgWrap(
      "#DCFCE7",
      '<circle cx="47" cy="17" r="6" fill="#FFD166"/>' +
      '<polygon points="10,49 26,18 42,49" fill="#64748B" stroke="#1E293B" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<polygon points="28,49 41,24 54,49" fill="#94A3B8" stroke="#1E293B" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<polygon points="21,28 26,18 31,28 28,26 26,29 24,26" fill="#FFF"/>' +
      '<polygon points="37,32 41,24 45,32 43,30 41,33 39,30" fill="#FFF"/>'
    ),

    city: svgWrap(
      "#E0E7FF",
      '<rect x="11" y="24" width="14" height="28" rx="2" fill="#818CF8" stroke="#312E81" stroke-width="2"/>' +
      '<rect x="24" y="13" width="16" height="39" rx="2" fill="#FF5C7C" stroke="#312E81" stroke-width="2"/>' +
      '<rect x="39" y="21" width="14" height="31" rx="2" fill="#34D399" stroke="#312E81" stroke-width="2"/>' +
      '<path d="M15 30 H21 M15 36 H21 M29 19 H35 M29 25 H35 M29 31 H35 M43 27 H49 M43 33 H49" stroke="#FEF08A" stroke-width="2.5" stroke-linecap="round"/>'
    ),

    video: svgWrap(
      "#FFE4E6",
      '<rect x="10" y="16" width="44" height="32" rx="9" fill="#FF4D6D" stroke="#881337" stroke-width="2.4"/>' +
      '<polygon points="27,24 27,40 41,32" fill="#FFFFFF"/>' +
      '<circle cx="17" cy="14" r="3" fill="#FFD166"/>' +
      '<circle cx="50" cy="49" r="3" fill="#38BDF8"/>'
    ),

    camera: svgWrap(
      "#E0F2FE",
      '<rect x="12" y="21" width="40" height="28" rx="7" fill="#38BDF8" stroke="#0C4A6E" stroke-width="2.4"/>' +
      '<path d="M23 21 L26 15 H38 L41 21" fill="#0284C7" stroke="#0C4A6E" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="32" cy="35" r="9" fill="#FFFFFF" stroke="#0C4A6E" stroke-width="2.4"/>' +
      '<circle cx="32" cy="35" r="4.5" fill="#6366F1"/>' +
      '<circle cx="44" cy="27" r="2.4" fill="#FFD166"/>'
    ),

    message: svgWrap(
      "#EDE9FE",
      '<path d="M12 18 H44 A6 6 0 0 1 50 24 V38 A6 6 0 0 1 44 44 H25 L16 51 V44 H12 A6 6 0 0 1 6 38 V24 A6 6 0 0 1 12 18 Z" transform="translate(4,-2)" fill="#7C3AED" stroke="#2E1065" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="23" cy="29" r="2.5" fill="#FFF"/>' +
      '<circle cx="32" cy="29" r="2.5" fill="#FFF"/>' +
      '<circle cx="41" cy="29" r="2.5" fill="#FFF"/>'
    ),

    kind_message: svgWrap(
      "#FFE4EA",
      '<rect x="11" y="18" width="42" height="28" rx="6" fill="#FFFFFF" stroke="#BE123C" stroke-width="2.4"/>' +
      '<path d="M12 20 L32 34 L52 20" fill="none" stroke="#BE123C" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M32 39 C26 34 23 28 28 25 C30.5 23.5 32 26 32 26 C32 26 33.5 23.5 36 25 C41 28 38 34 32 39 Z" fill="#FF4D6D"/>'
    ),

    food: svgWrap(
      "#FEF3C7",
      '<path d="M16 28 Q16 14 32 14 Q48 14 48 28 Z" fill="#F59E0B" stroke="#78350F" stroke-width="2.2"/>' +
      '<path d="M13 31 Q20 27 26 31 Q32 35 38 31 Q44 27 51 31" fill="none" stroke="#22C55E" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="15" y="34" width="34" height="6" rx="3" fill="#92400E"/>' +
      '<rect x="16" y="40" width="32" height="8" rx="4" fill="#F59E0B" stroke="#78350F" stroke-width="2.2"/>'
    ),

    friends: svgWrap(
      "#CCFBF1",
      '<circle cx="22" cy="24" r="8" fill="#FF8FA3" stroke="#1F2438" stroke-width="2.2"/>' +
      '<circle cx="42" cy="24" r="8" fill="#FFD166" stroke="#1F2438" stroke-width="2.2"/>' +
      '<path d="M11 49 C11 38 33 38 33 49" fill="#FF5C7C" stroke="#1F2438" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M31 49 C31 38 53 38 53 49" fill="#06B68A" stroke="#1F2438" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M32 19 C29 15 26 11 30 9.5 C31.5 9 32 10.8 32 10.8 C32 10.8 32.5 9 34 9.5 C38 11 35 15 32 19 Z" fill="#FF4D6D"/>'
    ),

    comedy: svgWrap(
      "#FEF08A",
      '<circle cx="32" cy="32" r="19" fill="#FFD43B" stroke="#92400E" stroke-width="2.4"/>' +
      '<path d="M22 26 Q25 22 28 26 M36 26 Q39 22 42 26" fill="none" stroke="#78350F" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M22 35 Q32 47 42 35 Z" fill="#FFFFFF" stroke="#78350F" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="19" cy="33" r="2.8" fill="#FF758F" opacity="0.7"/>' +
      '<circle cx="45" cy="33" r="2.8" fill="#FF758F" opacity="0.7"/>'
    ),

    action: svgWrap(
      "#FFE8CC",
      '<polygon points="35,10 17,35 30,35 27,54 47,28 34,28" fill="#FF5C7C" stroke="#7F1D1D" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cx="17" cy="18" r="3" fill="#FFB703"/>' +
      '<circle cx="49" cy="46" r="3" fill="#6C5CE7"/>'
    ),

    cartoons: svgWrap(
      "#E0F2FE",
      '<path d="M25 18 L20 11 M39 18 L44 11" stroke="#0F172A" stroke-width="2.4" stroke-linecap="round"/>' +
      '<rect x="12" y="18" width="40" height="31" rx="8" fill="#6C5CE7" stroke="#1E1B4B" stroke-width="2.4"/>' +
      '<rect x="17" y="23" width="24" height="21" rx="4" fill="#FEF08A"/>' +
      '<circle cx="25" cy="32" r="2.2" fill="#1E1B4B"/>' +
      '<circle cx="33" cy="32" r="2.2" fill="#1E1B4B"/>' +
      '<path d="M26 37 Q29 40 32 37" fill="none" stroke="#1E1B4B" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="46" cy="28" r="2.4" fill="#FF5C7C"/>' +
      '<circle cx="46" cy="37" r="2.4" fill="#34D399"/>'
    ),

    dance: svgWrap(
      "#FCE7F3",
      '<circle cx="32" cy="30" r="14" fill="#A855F7" stroke="#4C1D95" stroke-width="2.2"/>' +
      '<path d="M18 30 H46 M32 16 V44 M22 20 Q32 26 42 20 M22 40 Q32 34 42 40" fill="none" stroke="#F5D0FE" stroke-width="1.6"/>' +
      '<path d="M15 47 V37 L21 35 V45" fill="none" stroke="#EC4899" stroke-width="2.5" stroke-linecap="round"/>' +
      '<circle cx="13.5" cy="48" r="3" fill="#EC4899"/>' +
      '<circle cx="49" cy="18" r="3" fill="#FBBF24"/>'
    ),

    book: svgWrap(
      "#DBEAFE",
      '<path d="M12 18 Q22 14 32 20 Q42 14 52 18 V47 Q42 43 32 48 Q22 43 12 47 Z" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<line x1="32" y1="20" x2="32" y2="48" stroke="#1D4ED8" stroke-width="2.2"/>' +
      '<path d="M17 26 H27 M17 32 H27 M37 26 H47 M37 32 H47" stroke="#93C5FD" stroke-width="2.4" stroke-linecap="round"/>'
    ),

    toy: svgWrap(
      "#FEF3C7",
      '<rect x="17" y="21" width="30" height="25" rx="7" fill="#38BDF8" stroke="#0C4A6E" stroke-width="2.4"/>' +
      '<line x1="32" y1="21" x2="32" y2="14" stroke="#0C4A6E" stroke-width="2.4"/>' +
      '<circle cx="32" cy="12" r="3.5" fill="#FF5C7C" stroke="#0C4A6E" stroke-width="1.8"/>' +
      '<circle cx="25" cy="31" r="3" fill="#FFF"/>' +
      '<circle cx="39" cy="31" r="3" fill="#FFF"/>' +
      '<circle cx="25" cy="31" r="1.4" fill="#0C4A6E"/>' +
      '<circle cx="39" cy="31" r="1.4" fill="#0C4A6E"/>' +
      '<rect x="24" y="38" width="16" height="4" rx="2" fill="#FFD166"/>'
    ),

    treat: svgWrap(
      "#FFE4E6",
      '<path d="M19 34 H45 L41 51 H23 Z" fill="#F59E0B" stroke="#78350F" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M17 34 Q17 22 32 22 Q47 22 47 34 Z" fill="#FF758F" stroke="#881337" stroke-width="2.2"/>' +
      '<circle cx="32" cy="18" r="4" fill="#E11D48"/>' +
      '<circle cx="26" cy="29" r="1.8" fill="#FEF08A"/>' +
      '<circle cx="38" cy="28" r="1.8" fill="#A7F3D0"/>'
    ),

    music: svgWrap(
      "#EDE9FE",
      '<path d="M17 36 V31 A15 15 0 0 1 47 31 V36" fill="none" stroke="#4C1D95" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="12" y="32" width="9" height="16" rx="4.5" fill="#FF5C7C" stroke="#4C1D95" stroke-width="2.2"/>' +
      '<rect x="43" y="32" width="9" height="16" rx="4.5" fill="#FF5C7C" stroke="#4C1D95" stroke-width="2.2"/>' +
      '<circle cx="32" cy="35" r="3" fill="#06B68A"/>'
    ),

    listen: svgWrap(
      "#D1FAE5",
      '<circle cx="32" cy="32" r="18" fill="#10B981" stroke="#065F46" stroke-width="2.4"/>' +
      '<path d="M32 42 C24 36 20 29 25 24 C28 21 32 24.5 32 24.5 C32 24.5 36 21 39 24 C44 29 40 36 32 42 Z" fill="#FFFFFF"/>'
    ),

    coffee: svgWrap(
      "#FDE68A",
      '<rect x="16" y="25" width="26" height="23" rx="6" fill="#FFFFFF" stroke="#78350F" stroke-width="2.4"/>' +
      '<path d="M42 29 H47 A4 4 0 0 1 47 40 H42" fill="none" stroke="#78350F" stroke-width="2.4"/>' +
      '<path d="M23 19 Q25 14 23 11 M31 19 Q33 14 31 11" fill="none" stroke="#B45309" stroke-width="2.2" stroke-linecap="round"/>' +
      '<rect x="19" y="28" width="20" height="5" rx="2" fill="#92400E"/>'
    ),

    ice_cream: svgWrap(
      "#FCE7F3",
      '<polygon points="22,31 42,31 32,53" fill="#F59E0B" stroke="#78350F" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="27" cy="26" r="8" fill="#FF8FA3" stroke="#881337" stroke-width="2"/>' +
      '<circle cx="37" cy="26" r="8" fill="#6EE7B7" stroke="#065F46" stroke-width="2"/>' +
      '<circle cx="32" cy="19" r="8" fill="#FEF08A" stroke="#92400E" stroke-width="2"/>'
    ),

    default: svgWrap(
      "#FFF3BF",
      '<polygon points="32,12 37.5,23.5 50,25.2 41,34 43.2,46.5 32,40.5 20.8,46.5 23,34 14,25.2 26.5,23.5" fill="#FFB703" stroke="#92400E" stroke-width="2.3" stroke-linejoin="round"/>' +
      '<circle cx="28.5" cy="29.5" r="1.8" fill="#78350F"/>' +
      '<circle cx="35.5" cy="29.5" r="1.8" fill="#78350F"/>' +
      '<path d="M29 34 Q32 36.5 35 34" fill="none" stroke="#78350F" stroke-width="1.8" stroke-linecap="round"/>'
    )
  };

  const MATCH_RULES = [
    { keys: ["cat", "kitty", "kitten"], art: "cat" },
    { keys: ["dog", "puppy", "pup"], art: "dog" },
    { keys: ["movie", "cinema", "film"], art: "movie" },
    { keys: ["go out", "outside", "park", "hang out", "walk"], art: "go_out" },
    { keys: ["sleep", "relax", "nap", "bed", "rest"], art: "sleep" },
    { keys: ["pizza"], art: "pizza" },
    { keys: ["chips", "crisp", "fries"], art: "chips" },
    { keys: ["chocolate", "choco", "candy"], art: "chocolate" },
    { keys: ["beach", "ocean", "sea", "island"], art: "beach" },
    { keys: ["mountain", "mountains", "hill", "hiking", "cabin"], art: "mountains" },
    { keys: ["city", "town", "downtown"], art: "city" },
    { keys: ["video", "videos", "youtube", "tiktok", "reel"], art: "video" },
    { keys: ["photo", "photos", "camera", "selfie", "picture"], art: "camera" },
    { keys: ["kind message", "sweet message", "love note"], art: "kind_message" },
    { keys: ["message", "messages", "text", "chat"], art: "message" },
    { keys: ["favorite food", "food", "burger", "meal", "dinner"], art: "food" },
    { keys: ["talk with friends", "spending time", "friend", "friends", "bestie"], art: "friends" },
    { keys: ["comedy", "laugh", "funny", "joke"], art: "comedy" },
    { keys: ["action", "adventure", "superhero"], art: "action" },
    { keys: ["cartoon", "cartoons", "anime", "animation"], art: "cartoons" },
    { keys: ["dance", "party", "disco"], art: "dance" },
    { keys: ["snack", "snacks"], art: "chips" },
    { keys: ["book", "read", "novel", "comic"], art: "book" },
    { keys: ["toy", "game", "plush"], art: "toy" },
    { keys: ["treat", "cake", "cupcake", "cookie", "sweet", "dessert"], art: "treat" },
    { keys: ["music", "song", "sing", "karaoke", "playlist"], art: "music" },
    { keys: ["listen", "hear", "support"], art: "listen" },
    { keys: ["coffee", "latte", "espresso", "tea", "boba"], art: "coffee" },
    { keys: ["ice cream", "gelato", "sundae"], art: "ice_cream" }
  ];

  function getOptionSvg(optionText) {
    const normalized = String(optionText || "").trim().toLowerCase();
    if (!normalized) return ART.default;

    for (let i = 0; i < MATCH_RULES.length; i++) {
      const rule = MATCH_RULES[i];
      for (let k = 0; k < rule.keys.length; k++) {
        const kw = rule.keys[k];
        const regex = new RegExp("(^|\\b)" + kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\b|$)", "i");
        if (regex.test(normalized)) {
          return ART[rule.art] || ART.default;
        }
      }
    }

    return ART.default;
  }

  window.OptionArt = {
    getOptionSvg: getOptionSvg
  };
})();
