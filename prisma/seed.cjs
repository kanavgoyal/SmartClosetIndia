const {
  PrismaClient,
  ClosetCategory,
  ClosetZoneType,
  ClothingImageSource,
  RecommendationSignal,
  RecommendationTargetType,
  ThemePreference,
  TripStatus,
  WishlistPriority,
} = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const demoUser = await prisma.user.upsert({
    where: { email: "demo@smartcloset.ai" },
    update: {
      name: "Demo User",
      onboardingCompleted: true,
      onboardingCompletedAt: new Date(),
      preferences: {
        upsert: {
          create: {
            city: "Bengaluru",
            stylePreferences: ["Minimal", "Smart casual"],
            commonUseCases: ["Office days", "Travel"],
            wardrobeGoals: ["Pack faster", "Improve outfit planning"],
            notificationPreferences: ["Weekly wardrobe digest", "Packing reminders"],
            themePreference: ThemePreference.SYSTEM,
            aiImageAnalysisConsent: true,
          },
          update: {
            city: "Bengaluru",
            stylePreferences: ["Minimal", "Smart casual"],
            commonUseCases: ["Office days", "Travel"],
            wardrobeGoals: ["Pack faster", "Improve outfit planning"],
            notificationPreferences: ["Weekly wardrobe digest", "Packing reminders"],
            themePreference: ThemePreference.SYSTEM,
            aiImageAnalysisConsent: true,
          },
        },
      },
      bodyProfile: {
        upsert: {
          create: {
            fitPreferences: ["Regular fit", "Tailored"],
            topSize: "M",
            bottomSize: "32",
            shoeSize: "9",
          },
          update: {
            fitPreferences: ["Regular fit", "Tailored"],
            topSize: "M",
            bottomSize: "32",
            shoeSize: "9",
          },
        },
      },
    },
    create: {
      email: "demo@smartcloset.ai",
      name: "Demo User",
      hashedPassword:
        "$2b$12$OnwqLgkyTqPbbmSyLVm1UuG3mh.GCfeXvSDrAfuqp0TR6YErLUEVm",
      onboardingCompleted: true,
      onboardingCompletedAt: new Date(),
      preferences: {
        create: {
          city: "Bengaluru",
          stylePreferences: ["Minimal", "Smart casual"],
          commonUseCases: ["Office days", "Travel"],
          wardrobeGoals: ["Pack faster", "Improve outfit planning"],
          notificationPreferences: ["Weekly wardrobe digest", "Packing reminders"],
          themePreference: ThemePreference.SYSTEM,
          aiImageAnalysisConsent: true,
        },
      },
      bodyProfile: {
        create: {
          fitPreferences: ["Regular fit", "Tailored"],
          topSize: "M",
          bottomSize: "32",
          shoeSize: "9",
        },
      },
    },
  });

  const hangingZone = await prisma.closetZone.upsert({
    where: {
      userId_name: {
        userId: demoUser.id,
        name: "Everyday Rail",
      },
    },
    update: {
      type: ClosetZoneType.HANGING,
      isDefault: true,
    },
    create: {
      userId: demoUser.id,
      name: "Everyday Rail",
      type: ClosetZoneType.HANGING,
      isDefault: true,
    },
  });

  const travelZone = await prisma.closetZone.upsert({
    where: {
      userId_name: {
        userId: demoUser.id,
        name: "Travel Shelf",
      },
    },
    update: {
      type: ClosetZoneType.SHELF,
    },
    create: {
      userId: demoUser.id,
      name: "Travel Shelf",
      type: ClosetZoneType.SHELF,
    },
  });

  const itemCount = await prisma.clothingItem.count({
    where: { userId: demoUser.id },
  });

  if (itemCount === 0) {
    await prisma.clothingItem.create({
      data: {
        userId: demoUser.id,
        zoneId: hangingZone.id,
        name: "Stone Oxford Shirt",
        category: ClosetCategory.TOP,
        primaryColor: "Stone",
        brand: "Uniqlo",
        tags: ["office", "travel"],
        seasonTags: ["all-season"],
        occasionTags: ["office", "smart-casual"],
        favorite: true,
        images: {
          create: [
            {
              url: "https://images.unsplash.com/photo-1603252109303-2751441dd157",
              source: ClothingImageSource.IMPORTED,
              isPrimary: true,
            },
          ],
        },
        attributes: {
          create: {
            material: "Cotton",
            colorFamily: "Neutral",
            fitTags: ["regular", "tailored"],
            careTags: ["machine-wash-cold"],
            warmthRating: 2,
            formalityRating: 4,
          },
        },
      },
    });

    await prisma.clothingItem.create({
      data: {
        userId: demoUser.id,
        zoneId: travelZone.id,
        name: "Navy Travel Trouser",
        category: ClosetCategory.BOTTOM,
        primaryColor: "Navy",
        brand: "Muji",
        tags: ["travel", "office"],
        seasonTags: ["all-season"],
        occasionTags: ["office", "flight"],
        images: {
          create: [
            {
              url: "https://images.unsplash.com/photo-1506629905607-2d8e86c8f4f3",
              source: ClothingImageSource.IMPORTED,
              isPrimary: true,
            },
          ],
        },
        attributes: {
          create: {
            material: "Stretch twill",
            colorFamily: "Blue",
            fitTags: ["regular"],
            careTags: ["machine-wash-cold"],
            warmthRating: 2,
            formalityRating: 4,
            stretchRating: 4,
          },
        },
      },
    });
  }

  const firstTwoItems = await prisma.clothingItem.findMany({
    where: { userId: demoUser.id },
    take: 2,
    orderBy: { createdAt: "asc" },
  });

  if ((await prisma.outfit.count({ where: { userId: demoUser.id } })) === 0 && firstTwoItems.length) {
    await prisma.outfit.create({
      data: {
        userId: demoUser.id,
        name: "Airport Smart Casual",
        occasion: "Travel",
        items: {
          create: firstTwoItems.map((item, index) => ({
            clothingItemId: item.id,
            sortOrder: index,
          })),
        },
      },
    });
  }

  if ((await prisma.trip.count({ where: { userId: demoUser.id } })) === 0) {
    const trip = await prisma.trip.create({
      data: {
        userId: demoUser.id,
        title: "Mumbai client trip",
        destination: "Mumbai",
        status: TripStatus.DRAFT,
      },
    });

    if (firstTwoItems.length) {
      await prisma.tripPackingItem.createMany({
        data: firstTwoItems.map((item) => ({
          tripId: trip.id,
          clothingItemId: item.id,
          name: item.name,
          quantity: 1,
          recommended: true,
        })),
      });
    }
  }

  if ((await prisma.wishlistItem.count({ where: { userId: demoUser.id } })) === 0) {
    await prisma.wishlistItem.create({
      data: {
        userId: demoUser.id,
        name: "Packable Rain Jacket",
        category: ClosetCategory.OUTERWEAR,
        brand: "Rains",
        priority: WishlistPriority.HIGH,
        notes: "For monsoon travel and flight layering.",
      },
    });
  }

  if ((await prisma.recommendationFeedback.count({ where: { userId: demoUser.id } })) === 0) {
    const firstItem = await prisma.clothingItem.findFirst({
      where: { userId: demoUser.id },
      orderBy: { createdAt: "asc" },
    });

    if (firstItem) {
      await prisma.recommendationFeedback.create({
        data: {
          userId: demoUser.id,
          targetType: RecommendationTargetType.CLOTHING_ITEM,
          signal: RecommendationSignal.LIKE,
          clothingItemId: firstItem.id,
          score: 5,
          reason: "High confidence for work travel.",
        },
      });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
