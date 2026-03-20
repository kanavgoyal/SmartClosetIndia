const {
  ClosetCategory,
  ClosetZoneType,
  ClothingImageSource,
  ClothingItemStatus,
  FitSentiment,
  LaundryBatchStatus,
  LaundryServiceType,
  OutfitItemRole,
  RecommendationSignal,
  RecommendationTargetType,
  WishlistPriority,
  WishlistStatus,
} = require("@prisma/client");

const FIXED_NOW = new Date("2026-03-15T09:00:00.000Z");
const DEMO_PASSWORD_HASH =
  "$2b$12$OnwqLgkyTqPbbmSyLVm1UuG3mh.GCfeXvSDrAfuqp0TR6YErLUEVm";
const SEEDED_EMAILS = [
  "demo@smartcloset.ai",
  "rhea.kapoor@smartcloset.ai",
  "naina.iyer@smartcloset.ai",
];

function daysAgo(days) {
  return new Date(FIXED_NOW.getTime() - days * 24 * 60 * 60 * 1000);
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function item(input) {
  return input;
}

function getColorFamily(color) {
  const normalized = color.toLowerCase();

  if (/(white|ivory|cream|stone|beige|sand|khaki|taupe)/.test(normalized)) return "Neutral";
  if (/(navy|blue|indigo|denim|teal|cobalt)/.test(normalized)) return "Blue";
  if (/(olive|green|sage|mint|emerald|forest)/.test(normalized)) return "Green";
  if (/(red|burgundy|maroon|wine|ruby|berry|plum)/.test(normalized)) return "Red";
  if (/(pink|fuchsia|rose|blush|peach|coral)/.test(normalized)) return "Pink";
  if (/(yellow|gold|mustard|lemon|saffron|champagne)/.test(normalized)) return "Yellow";
  if (/(brown|tan|cocoa|camel|chestnut|mocha|espresso|copper)/.test(normalized)) return "Brown";
  if (/(grey|gray|charcoal|graphite|silver|steel|ash|slate)/.test(normalized)) return "Grey";
  if (/black/.test(normalized)) return "Black";

  return "Multi";
}

function buildCareTags(material) {
  const normalized = material.toLowerCase();
  const tags = [];

  if (/(linen|cotton|poplin|voile)/.test(normalized)) tags.push("machine-wash-cold");
  if (/(wool|silk|satin|velvet|organza)/.test(normalized)) tags.push("dry-clean");
  if (/denim/.test(normalized)) tags.push("wash-inside-out");
  if (/(performance|jersey|mesh|compression|technical)/.test(normalized)) tags.push("quick-dry");

  return unique(tags.length ? tags : ["gentle-cycle"]);
}

function generateImageQuery(userProfile, blueprint, category) {
  return unique([
    userProfile.imageAudience,
    blueprint.color,
    blueprint.pattern && blueprint.pattern !== "Solid" ? blueprint.pattern : null,
    blueprint.material,
    blueprint.subcategory,
    category.replaceAll("_", " ").toLowerCase(),
    blueprint.occasions[0],
    "fashion studio clothing",
  ]).join(" ");
}

const CURATED_IMAGE_LIBRARY = {
  [ClosetCategory.TOP]: [
    "photo-1483985988355-763728e1935b",
    "photo-1521572163474-6864f9cf17ab",
    "photo-1515886657613-9f3515b0c78f",
    "photo-1487412720507-e7ab37603c6f",
    "photo-1496747611176-843222e1e57c",
  ],
  [ClosetCategory.BOTTOM]: [
    "photo-1541099649105-f69ad21f3246",
    "photo-1473966968600-fa801b869a1a",
    "photo-1506629905607-d9c297d5f6f0",
    "photo-1529139574466-a303027c1d8b",
    "photo-1483985988355-763728e1935b",
  ],
  [ClosetCategory.OUTERWEAR]: [
    "photo-1512436991641-6745cdb1723f",
    "photo-1529139574466-a303027c1d8b",
    "photo-1515886657613-9f3515b0c78f",
    "photo-1517841905240-472988babdf9",
    "photo-1524504388940-b1c1722653e1",
  ],
  [ClosetCategory.FORMAL]: [
    "photo-1507679799987-c73779587ccf",
    "photo-1515886657613-9f3515b0c78f",
    "photo-1521572267360-ee0c2909d518",
    "photo-1496747611176-843222e1e57c",
    "photo-1483985988355-763728e1935b",
  ],
  [ClosetCategory.ACTIVEWEAR]: [
    "photo-1518611012118-696072aa579a",
    "photo-1517836357463-d25dfeac3438",
    "photo-1515886657613-9f3515b0c78f",
    "photo-1483985988355-763728e1935b",
    "photo-1521572267360-ee0c2909d518",
  ],
  [ClosetCategory.LOUNGEWEAR]: [
    "photo-1515886657613-9f3515b0c78f",
    "photo-1496747611176-843222e1e57c",
    "photo-1487412720507-e7ab37603c6f",
    "photo-1512436991641-6745cdb1723f",
    "photo-1524504388940-b1c1722653e1",
  ],
  [ClosetCategory.FOOTWEAR]: [
    "photo-1542291026-7eec264c27ff",
    "photo-1549298916-b41d501d3772",
    "photo-1525966222134-fcfa99b8ae77",
    "photo-1460353581641-37baddab0fa2",
    "photo-1491553895911-0055eca6402d",
  ],
  [ClosetCategory.ACCESSORY]: [
    "photo-1523170335258-f5ed11844a49",
    "photo-1503342217505-b0a15ec3261c",
    "photo-1512436991641-6745cdb1723f",
    "photo-1506629905607-d9c297d5f6f0",
    "photo-1521572267360-ee0c2909d518",
  ],
  [ClosetCategory.OTHER]: [
    "photo-1507679799987-c73779587ccf",
    "photo-1496747611176-843222e1e57c",
    "photo-1512436991641-6745cdb1723f",
    "photo-1521572267360-ee0c2909d518",
    "photo-1483985988355-763728e1935b",
  ],
};

function generateImageUrl(userProfile, blueprint, category, uniqueSeed) {
  const query = generateImageQuery(userProfile, blueprint, category);
  const imagePool = CURATED_IMAGE_LIBRARY[category] ?? CURATED_IMAGE_LIBRARY[ClosetCategory.TOP];
  const imageId = imagePool[uniqueSeed % imagePool.length];
  const encodedQuery = encodeURIComponent(query);

  return {
    query,
    url: `https://images.unsplash.com/${imageId}?auto=format&fit=crop&w=1200&h=1600&q=80&crop=entropy&dpr=1&ixlib=rb-4.1.0&fm=jpg&search=${encodedQuery}`,
  };
}

function getStatusForItem(category, index) {
  if (category === ClosetCategory.FORMAL && index === 9) return ClothingItemStatus.LENT_OUT;
  if (category === ClosetCategory.OTHER && index === 9) return ClothingItemStatus.DAMAGED;
  if (category === ClosetCategory.LOUNGEWEAR && index === 9) return ClothingItemStatus.RETIRED;

  return [
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.AVAILABLE,
    ClothingItemStatus.IN_LAUNDRY,
    ClothingItemStatus.IN_DRY_CLEAN,
    ClothingItemStatus.IN_IRONING,
    ClothingItemStatus.IN_ALTERATION,
    ClothingItemStatus.IN_STORAGE,
    ClothingItemStatus.PACKED,
  ][index];
}

function getZoneNameForItem(category, status) {
  if ([ClothingItemStatus.IN_LAUNDRY, ClothingItemStatus.IN_DRY_CLEAN, ClothingItemStatus.IN_IRONING, ClothingItemStatus.IN_ALTERATION].includes(status)) {
    return "Laundry Queue";
  }

  if ([ClothingItemStatus.IN_STORAGE, ClothingItemStatus.DAMAGED, ClothingItemStatus.RETIRED].includes(status)) {
    return "Storage Bin";
  }

  if (category === ClosetCategory.FOOTWEAR) return "Footwear Shelf";
  if (category === ClosetCategory.FORMAL) return "Occasion Rack";
  if ([ClosetCategory.ACCESSORY, ClosetCategory.OTHER].includes(category)) return "Travel Shelf";
  if ([ClosetCategory.BOTTOM, ClosetCategory.ACTIVEWEAR, ClosetCategory.LOUNGEWEAR].includes(category)) return "Core Drawer";

  return "Daily Rail";
}

function getSizeLabel(userProfile, category) {
  if (category === ClosetCategory.BOTTOM) return userProfile.bottomSize;
  if (category === ClosetCategory.FOOTWEAR) return userProfile.shoeSize;
  if (category === ClosetCategory.ACCESSORY) return "One size";
  return userProfile.topSize;
}

function getWearCount(status, index, category) {
  if (status === ClothingItemStatus.RETIRED) return 20 + index;
  if (status === ClothingItemStatus.DAMAGED) return 7 + index;
  if ([ClothingItemStatus.IN_LAUNDRY, ClothingItemStatus.IN_DRY_CLEAN, ClothingItemStatus.IN_IRONING, ClothingItemStatus.IN_ALTERATION].includes(status)) {
    return 6 + index;
  }
  if ([ClothingItemStatus.PACKED, ClothingItemStatus.IN_STORAGE].includes(status)) return 1 + (index % 3);
  if (category === ClosetCategory.ACTIVEWEAR) return 8 + index;
  return 2 + index;
}

function getRoleForCategory(category) {
  if (category === ClosetCategory.FOOTWEAR) return OutfitItemRole.FOOTWEAR;
  if (category === ClosetCategory.ACCESSORY) return OutfitItemRole.ACCESSORY;
  if (category === ClosetCategory.OUTERWEAR) return OutfitItemRole.LAYER;
  return OutfitItemRole.CORE;
}

function generateUserProfile(userProfile) {
  return {
    email: userProfile.email,
    name: userProfile.name,
    emailVerified: daysAgo(60 - userProfile.index * 6),
    hashedPassword: DEMO_PASSWORD_HASH,
    onboardingCompleted: true,
    onboardingCompletedAt: daysAgo(40 - userProfile.index * 6),
    preferences: {
      create: {
        city: userProfile.city,
        stylePreferences: userProfile.stylePreferences,
        commonUseCases: userProfile.commonUseCases,
        wardrobeGoals: userProfile.wardrobeGoals,
        notificationPreferences: userProfile.notificationPreferences,
        laundryReminderEnabled: true,
        tripPackingReminderEnabled: true,
        morningRecommendationReminderEnabled: userProfile.index !== 2,
        reminderLeadHours: 18 + userProfile.index * 6,
        morningReminderTime: userProfile.index === 1 ? "07:15" : "08:00",
        themePreference: userProfile.themePreference,
        isProfilePrivate: userProfile.index === 1,
        aiImageAnalysisConsent: true,
      },
    },
    bodyProfile: {
      create: {
        fitPreferences: userProfile.fitPreferences,
        heightCm: userProfile.heightCm,
        weightKg: userProfile.weightKg,
        topSize: userProfile.topSize,
        bottomSize: userProfile.bottomSize,
        shoeSize: userProfile.shoeSize,
        notes: userProfile.bodyNotes,
      },
    },
  };
}

function buildClothingItem(userProfile, category, blueprint, itemIndex, categoryIndex, zoneId) {
  const status = getStatusForItem(category, itemIndex);
  const wearCount = getWearCount(status, itemIndex, category);
  const image = generateImageUrl(
    userProfile,
    blueprint,
    category,
    userProfile.index * 1000 + categoryIndex * 100 + itemIndex,
  );

  return {
    query: image.query,
    data: {
      name: blueprint.name,
      category,
      subcategory: blueprint.subcategory,
      status,
      statusUpdatedAt: daysAgo(categoryIndex * 3 + itemIndex + 1),
      primaryColor: blueprint.color,
      brand: blueprint.brand,
      sizeLabel: getSizeLabel(userProfile, category),
      fitLabel: blueprint.fit,
      notes: blueprint.notes ?? `${blueprint.name} anchors ${userProfile.seedTag} coverage.`,
      tags: unique([
        blueprint.subcategory,
        blueprint.material,
        blueprint.pattern ?? "Solid",
        ...blueprint.occasions,
        ...blueprint.seasons,
        userProfile.seedTag,
      ]),
      seasonTags: blueprint.seasons,
      occasionTags: blueprint.occasions,
      purchaseDate: daysAgo(30 + categoryIndex * 25 + itemIndex * 9),
      purchasePrice: blueprint.price,
      wearCount,
      lastWornAt:
        status === ClothingItemStatus.RETIRED
          ? daysAgo(200 - itemIndex)
          : wearCount > 0
            ? daysAgo(3 + categoryIndex * 4 + itemIndex)
            : null,
      favorite:
        status === ClothingItemStatus.AVAILABLE &&
        [0, 1].includes(itemIndex) &&
        [ClosetCategory.TOP, ClosetCategory.BOTTOM, ClosetCategory.FORMAL, ClosetCategory.FOOTWEAR].includes(category),
      zoneId,
      images: {
        create: [
          {
            url: image.url,
            filename: `${slugify(blueprint.name)}-${itemIndex + 1}.jpg`,
            mimeType: "image/jpeg",
            bytes: 240000 + categoryIndex * 2500 + itemIndex * 711,
            width: 1200,
            height: 1600,
            source: ClothingImageSource.IMPORTED,
            isPrimary: true,
            analyzedAt: daysAgo(itemIndex + 2),
          },
        ],
      },
      attributes: {
        create: {
          material: blueprint.material,
          pattern: blueprint.pattern ?? "Solid",
          colorFamily: getColorFamily(blueprint.color),
          fitTags: unique([blueprint.fit.toLowerCase(), blueprint.subcategory.toLowerCase()]),
          careTags: buildCareTags(blueprint.material),
          careNotes:
            blueprint.careNotes ??
            `${blueprint.material} piece. Preserve structure with gentle care and proper storage.`,
          warmthRating: blueprint.warmth,
          formalityRating: blueprint.formality,
          stretchRating: blueprint.stretch ?? 2,
          waterResistanceRating: blueprint.waterResistance ?? 1,
          aiSummary: `Seeded metadata for ${blueprint.color} ${blueprint.subcategory.toLowerCase()}.`,
        },
      },
    },
  };
}

function buildBrandFitMemories(userProfile) {
  return [
    { brand: userProfile.favoriteBrands[0], category: ClosetCategory.TOP, usualSize: userProfile.topSize, recommendedSize: userProfile.topSize, sentiment: FitSentiment.JUST_RIGHT, notes: "Consistent fit across repeated purchases.", lastConfirmedAt: daysAgo(90) },
    { brand: userProfile.favoriteBrands[1], category: ClosetCategory.BOTTOM, usualSize: userProfile.bottomSize, recommendedSize: userProfile.bottomSize, sentiment: FitSentiment.JUST_RIGHT, notes: "Bottom fit stays reliable across cuts.", lastConfirmedAt: daysAgo(70) },
    { brand: userProfile.favoriteBrands[2], category: ClosetCategory.FOOTWEAR, usualSize: userProfile.shoeSize, recommendedSize: userProfile.shoeSize, sentiment: FitSentiment.JUST_RIGHT, notes: "Footwear size confirmed after repeat wear.", lastConfirmedAt: daysAgo(50) },
  ];
}

function buildWishlistEntries(userProfile) {
  return [
    { name: userProfile.wishlist[0], category: ClosetCategory.OUTERWEAR, brand: userProfile.favoriteBrands[0], priority: WishlistPriority.HIGH, status: WishlistStatus.ACTIVE, notes: "Closes a practical wardrobe gap without duplicating current favorites.", targetPrice: 129, currentPrice: 149 },
    { name: userProfile.wishlist[1], category: ClosetCategory.FOOTWEAR, brand: userProfile.favoriteBrands[1], priority: WishlistPriority.MEDIUM, status: WishlistStatus.ACTIVE, notes: "Purpose-based addition for travel or occasion flexibility.", targetPrice: 99, currentPrice: 118 },
    { name: userProfile.wishlist[2], category: ClosetCategory.ACCESSORY, brand: userProfile.favoriteBrands[2], priority: WishlistPriority.MEDIUM, status: WishlistStatus.DISMISSED, notes: "Dismissed item kept to exercise wishlist state handling.", targetPrice: 55, currentPrice: 65 },
    { name: userProfile.wishlist[3], category: ClosetCategory.FORMAL, brand: userProfile.favoriteBrands[0], priority: WishlistPriority.HIGH, status: WishlistStatus.PURCHASED, notes: "Previously purchased item retained for shopping feedback coverage.", targetPrice: 189, currentPrice: 179 },
  ];
}

function buildOutfitDefinitions(userProfile, items) {
  const available = (predicate) => items.find((item) => item.status === ClothingItemStatus.AVAILABLE && predicate(item));
  const top = available((item) => [ClosetCategory.TOP, ClosetCategory.FORMAL, ClosetCategory.ACTIVEWEAR, ClosetCategory.LOUNGEWEAR].includes(item.category));
  const officeTop = available((item) => item.category === ClosetCategory.TOP && item.occasionTags.includes("Office"));
  const bottom = available((item) => item.category === ClosetCategory.BOTTOM);
  const footwear = available((item) => item.category === ClosetCategory.FOOTWEAR);
  const layer = available((item) => item.category === ClosetCategory.OUTERWEAR);
  const accessory = available((item) => item.category === ClosetCategory.ACCESSORY);
  const formal = available((item) => item.category === ClosetCategory.FORMAL);
  const activewear = available((item) => item.category === ClosetCategory.ACTIVEWEAR);
  const loungewear = available((item) => item.category === ClosetCategory.LOUNGEWEAR);

  return [
    { name: `${userProfile.name.split(" ")[0]}'s Power Office`, occasion: "Office", notes: "Structured weekday anchor outfit.", isFavorite: true, wornAt: daysAgo(11), itemIds: unique([officeTop?.id, bottom?.id, footwear?.id, layer?.id, accessory?.id]) },
    { name: `${userProfile.name.split(" ")[0]}'s Travel Smart`, occasion: "Travel", notes: "Comfort-first travel combination.", isFavorite: false, wornAt: daysAgo(19), itemIds: unique([top?.id, bottom?.id, footwear?.id, layer?.id, accessory?.id]) },
    { name: `${userProfile.name.split(" ")[0]}'s Evening Event`, occasion: "Event", notes: "Dressier saved outfit for recommendation coverage.", isFavorite: true, wornAt: daysAgo(27), itemIds: unique([formal?.id, footwear?.id, accessory?.id, layer?.id]) },
    { name: `${userProfile.name.split(" ")[0]}'s Weekend Reset`, occasion: "Everyday", notes: "Low-friction daily rotation outfit.", isFavorite: false, wornAt: daysAgo(7), itemIds: unique([top?.id, bottom?.id, footwear?.id, accessory?.id]) },
    { name: `${userProfile.name.split(" ")[0]}'s Active Start`, occasion: "Workout", notes: "Workout-ready saved combination.", isFavorite: false, wornAt: daysAgo(3), itemIds: unique([activewear?.id, footwear?.id, accessory?.id]) },
    { name: `${userProfile.name.split(" ")[0]}'s Wind Down`, occasion: "Everyday", notes: "Lounge-oriented evening outfit.", isFavorite: false, wornAt: daysAgo(14), itemIds: unique([loungewear?.id, footwear?.id]) },
  ].filter((outfit) => outfit.itemIds.length >= 2);
}

async function createLaundryBatches(prisma, userId, itemsByStatus) {
  const createBatch = (name, serviceType, status, itemStatus, items, daysSentAgo, daysReturnDelta, notes) =>
    items.length
      ? prisma.laundryBatch.create({
          data: {
            userId,
            name,
            serviceType,
            vendorName:
              serviceType === LaundryServiceType.DRY_CLEAN
                ? "Pressed & Poised"
                : serviceType === LaundryServiceType.ALTERATION
                  ? "Hemline Atelier"
                  : serviceType === LaundryServiceType.IRONING
                    ? "Sharp Fold Studio"
                    : "Cloud Wash Co.",
            status,
            sentAt: daysAgo(daysSentAgo),
            expectedReturnAt: daysAgo(daysReturnDelta),
            notes,
            actualReturnAt: status === LaundryBatchStatus.RETURNED ? daysAgo(daysReturnDelta) : null,
            completedAt: status === LaundryBatchStatus.RETURNED ? daysAgo(daysReturnDelta) : null,
            items: {
              create: items.map((item) => ({
                clothingItemId: item.id,
                statusBeforeService: ClothingItemStatus.AVAILABLE,
                statusAppliedOnSend: itemStatus,
                statusAfterReturn:
                  status === LaundryBatchStatus.RETURNED ? ClothingItemStatus.AVAILABLE : null,
                returnedAt: status === LaundryBatchStatus.RETURNED ? daysAgo(daysReturnDelta) : null,
                careNotes: item.attributes.material,
              })),
            },
          },
        })
      : null;

  const activeLaundry = await createBatch(
    "Weekly Refresh",
    LaundryServiceType.LAUNDRY,
    LaundryBatchStatus.SENT,
    ClothingItemStatus.IN_LAUNDRY,
    itemsByStatus[ClothingItemStatus.IN_LAUNDRY].slice(0, 2),
    2,
    -1,
    "Current wash cycle for the active wardrobe rotation.",
  );

  const dryClean = await createBatch(
    "Formal Dry Clean",
    LaundryServiceType.DRY_CLEAN,
    LaundryBatchStatus.IN_SERVICE,
    ClothingItemStatus.IN_DRY_CLEAN,
    itemsByStatus[ClothingItemStatus.IN_DRY_CLEAN].slice(0, 2),
    4,
    1,
    "Formal pieces currently with external dry cleaning.",
  );

  const ironing = await createBatch(
    "Press Queue",
    LaundryServiceType.IRONING,
    LaundryBatchStatus.READY_FOR_RETURN,
    ClothingItemStatus.IN_IRONING,
    itemsByStatus[ClothingItemStatus.IN_IRONING].slice(0, 2),
    1,
    0,
    "Ready to be picked up from ironing service.",
  );

  const alteration = await createBatch(
    "Tailor Follow-up",
    LaundryServiceType.ALTERATION,
    LaundryBatchStatus.ACTIVE,
    ClothingItemStatus.IN_ALTERATION,
    itemsByStatus[ClothingItemStatus.IN_ALTERATION].slice(0, 1),
    3,
    -2,
    "Fit adjustment in progress.",
  );

  const returned = await createBatch(
    "Returned Capsule Refresh",
    LaundryServiceType.LAUNDRY,
    LaundryBatchStatus.RETURNED,
    ClothingItemStatus.IN_LAUNDRY,
    itemsByStatus[ClothingItemStatus.AVAILABLE].slice(0, 2),
    18,
    14,
    "Completed batch retained for history and reminder coverage.",
  );

  return [activeLaundry, dryClean, ironing, alteration, returned].filter(Boolean);
}

async function createTrips(prisma, userProfile, userId, items) {
  const availableItems = items.filter((item) => item.status === ClothingItemStatus.AVAILABLE);
  const tripDefinitions = [
    {
      title: `${userProfile.tripPrefix} City Break`,
      destination: userProfile.tripDestinations[0],
      startDate: daysAgo(-9),
      endDate: daysAgo(-5),
      tripType: userProfile.primaryTripType,
      occasionMix: userProfile.primaryTripOccasions,
      status: "READY",
      weatherSummary: userProfile.primaryWeatherSummary,
      notes: "Upcoming trip plan for packing and availability validation.",
      manualItems: ["Portable steamer", "Compression socks"],
    },
    {
      title: `${userProfile.tripPrefix} Family Reset`,
      destination: userProfile.tripDestinations[1],
      startDate: daysAgo(20),
      endDate: daysAgo(23),
      tripType: "LEISURE",
      occasionMix: ["Everyday", "Travel"],
      status: "DRAFT",
      weatherSummary: "Light rain expected with warm afternoons.",
      notes: "Draft trip kept for regenerate and edit flows.",
      manualItems: ["Packing cubes", "Laundry pouch"],
    },
  ];

  const trips = [];

  for (const [index, definition] of tripDefinitions.entries()) {
    const trip = await prisma.trip.create({
      data: {
        userId,
        title: definition.title,
        destination: definition.destination,
        startDate: definition.startDate,
        endDate: definition.endDate,
        tripType: definition.tripType,
        occasionMix: definition.occasionMix,
        status: definition.status,
        notes: definition.notes,
        weatherSummary: definition.weatherSummary,
      },
    });

    const recommendedItems = [
      ClosetCategory.TOP,
      ClosetCategory.BOTTOM,
      ClosetCategory.FOOTWEAR,
      ClosetCategory.OUTERWEAR,
      ClosetCategory.ACCESSORY,
      ClosetCategory.FORMAL,
    ]
      .map((category) => availableItems.find((item) => item.category === category))
      .filter(Boolean)
      .slice(0, index === 0 ? 5 : 4);

    await prisma.tripPackingItem.createMany({
      data: [
        ...recommendedItems.map((item, itemIndex) => ({
          tripId: trip.id,
          clothingItemId: item.id,
          name: item.name,
          quantity: 1,
          packed: index === 0 && itemIndex < 2,
          recommended: true,
          notes: "Seeded from currently available wardrobe inventory.",
        })),
        ...definition.manualItems.map((name) => ({
          tripId: trip.id,
          clothingItemId: null,
          name,
          quantity: 1,
          packed: false,
          recommended: false,
          notes: "Manual add to exercise missing-item and custom packing flows.",
        })),
      ],
    });

    trips.push(trip);
  }

  return trips;
}

async function createRecommendationFeedback(prisma, userId, items, outfits, trips, wishlistItems) {
  const favoriteItem = items.find((item) => item.favorite);
  const feedback = [];

  if (favoriteItem) {
    feedback.push({
      userId,
      targetType: RecommendationTargetType.CLOTHING_ITEM,
      signal: RecommendationSignal.LIKE,
      clothingItemId: favoriteItem.id,
      score: 5,
      reason: "Trusted anchor piece for strong recommendation confidence.",
    });
  }

  if (outfits[0]) {
    feedback.push({
      userId,
      targetType: RecommendationTargetType.OUTFIT,
      signal: RecommendationSignal.SAVED,
      outfitId: outfits[0].id,
      score: 5,
      reason: "Saved as a reliable repeat look.",
    });
  }

  if (outfits[1]) {
    feedback.push({
      userId,
      targetType: RecommendationTargetType.OUTFIT,
      signal: RecommendationSignal.TOO_FORMAL,
      outfitId: outfits[1].id,
      score: 2,
      reason: "Negative feedback kept for explainable tuning coverage.",
    });
  }

  if (trips[0]) {
    feedback.push({
      userId,
      targetType: RecommendationTargetType.TRIP,
      signal: RecommendationSignal.LIKE,
      tripId: trips[0].id,
      score: 4,
      reason: "Packing plan matched the trip context well.",
    });
  }

  if (wishlistItems[0]) {
    feedback.push({
      userId,
      targetType: RecommendationTargetType.WISHLIST_ITEM,
      signal: RecommendationSignal.BOUGHT,
      wishlistItemId: wishlistItems[0].id,
      score: 5,
      reason: "Converted purpose-led recommendation into a purchase.",
    });
  }

  if (feedback.length) {
    await prisma.recommendationFeedback.createMany({ data: feedback });
  }
}

async function seedUser(prisma, userProfile) {
  const user = await prisma.user.create({
    data: generateUserProfile(userProfile),
  });

  const zoneDefinitions = [
    { name: "Daily Rail", type: ClosetZoneType.HANGING, isDefault: true },
    { name: "Core Drawer", type: ClosetZoneType.DRAWER, isDefault: false },
    { name: "Occasion Rack", type: ClosetZoneType.HANGING, isDefault: false },
    { name: "Footwear Shelf", type: ClosetZoneType.SHELF, isDefault: false },
    { name: "Travel Shelf", type: ClosetZoneType.ENTRYWAY, isDefault: false },
    { name: "Storage Bin", type: ClosetZoneType.STORAGE, isDefault: false },
    { name: "Laundry Queue", type: ClosetZoneType.LAUNDRY, isDefault: false },
  ];

  const zones = {};

  for (const [index, zoneDefinition] of zoneDefinitions.entries()) {
    zones[zoneDefinition.name] = await prisma.closetZone.create({
      data: {
        userId: user.id,
        name: zoneDefinition.name,
        type: zoneDefinition.type,
        isDefault: zoneDefinition.isDefault,
        sortOrder: index,
        description: `${zoneDefinition.name} for ${userProfile.name}.`,
      },
    });
  }

  const createdItems = [];
  const sampleImageUrls = [];

  for (const [categoryIndex, category] of Object.values(ClosetCategory).entries()) {
    const blueprints = userProfile.clothingBlueprints[category];

    for (const [itemIndex, blueprint] of blueprints.entries()) {
      const status = getStatusForItem(category, itemIndex);
      const zoneName = getZoneNameForItem(category, status);
      const seededItem = buildClothingItem(
        userProfile,
        category,
        blueprint,
        itemIndex,
        categoryIndex,
        zones[zoneName].id,
      );

      const createdItem = await prisma.clothingItem.create({
        data: {
          userId: user.id,
          ...seededItem.data,
        },
        include: {
          images: true,
          attributes: true,
        },
      });

      createdItems.push(createdItem);
      if (sampleImageUrls.length < 5) {
        sampleImageUrls.push(createdItem.images[0].url);
      }
    }
  }

  await prisma.brandFitMemory.createMany({
    data: buildBrandFitMemories(userProfile).map((memory) => ({
      userId: user.id,
      ...memory,
    })),
  });

  const itemsByStatus = Object.fromEntries(
    Object.values(ClothingItemStatus).map((status) => [
      status,
      createdItems.filter((item) => item.status === status),
    ]),
  );

  const outfits = [];
  for (const definition of buildOutfitDefinitions(userProfile, createdItems)) {
    outfits.push(
      await prisma.outfit.create({
        data: {
          userId: user.id,
          name: definition.name,
          occasion: definition.occasion,
          notes: definition.notes,
          isFavorite: definition.isFavorite,
          wornAt: definition.wornAt,
          items: {
            create: definition.itemIds.map((itemId, index) => {
              const item = createdItems.find((entry) => entry.id === itemId);
              return {
                clothingItemId: itemId,
                sortOrder: index,
                role: getRoleForCategory(item.category),
              };
            }),
          },
        },
      }),
    );
  }

  await createLaundryBatches(prisma, user.id, itemsByStatus);
  const trips = await createTrips(prisma, userProfile, user.id, createdItems);

  const wishlistItems = [];
  for (const entry of buildWishlistEntries(userProfile)) {
    wishlistItems.push(
      await prisma.wishlistItem.create({
        data: {
          userId: user.id,
          ...entry,
          productUrl: `https://example.com/products/${slugify(entry.name)}`,
        },
      }),
    );
  }

  await createRecommendationFeedback(prisma, user.id, createdItems, outfits, trips, wishlistItems);

  return {
    email: user.email,
    name: user.name,
    itemCount: createdItems.length,
    imageCount: createdItems.reduce((sum, item) => sum + item.images.length, 0),
    sampleImageUrls,
  };
}

async function validateSeed(prisma, seedSummaries) {
  const users = await prisma.user.findMany({
    where: {
      email: {
        in: SEEDED_EMAILS,
      },
    },
    include: {
      clothingItems: {
        include: {
          images: true,
          attributes: true,
        },
      },
    },
  });

  if (users.length !== 3) {
    throw new Error(`Expected 3 seeded users, found ${users.length}.`);
  }

  const allStatuses = new Set();

  for (const user of users) {
    for (const category of Object.values(ClosetCategory)) {
      const count = user.clothingItems.filter((item) => item.category === category).length;
      if (count < 10) {
        throw new Error(`${user.email} has only ${count} items in ${category}.`);
      }
    }

    for (const item of user.clothingItems) {
      allStatuses.add(item.status);

      if (!item.images.length) {
        throw new Error(`${user.email} item ${item.name} is missing an image.`);
      }

      for (const image of item.images) {
        new URL(image.url);
        if (!image.filename) {
          throw new Error(`${user.email} item ${item.name} is missing an image filename.`);
        }
      }

      if (!item.attributes) {
        throw new Error(`${user.email} item ${item.name} is missing attributes.`);
      }
    }
  }

  for (const status of Object.values(ClothingItemStatus)) {
    if (!allStatuses.has(status)) {
      throw new Error(`Seed data is missing status coverage for ${status}.`);
    }
  }

  return {
    users: users.length,
    itemsPerUser: seedSummaries.map((summary) => ({
      email: summary.email,
      items: summary.itemCount,
    })),
    totalImages: seedSummaries.reduce((sum, summary) => sum + summary.imageCount, 0),
    sampleImageUrls: seedSummaries.flatMap((summary) => summary.sampleImageUrls).slice(0, 5),
  };
}

module.exports = {
  DEMO_PASSWORD_HASH,
  SEEDED_EMAILS,
  daysAgo,
  item,
  seedUser,
  slugify,
  unique,
  validateSeed,
};
