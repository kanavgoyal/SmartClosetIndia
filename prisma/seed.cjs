const { PrismaClient } = require("@prisma/client");
const profiles = require("./seed-profiles.cjs");
const { SEEDED_EMAILS, seedUser, validateSeed } = require("./seed-helpers.cjs");

const prisma = new PrismaClient();

async function main() {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: SEEDED_EMAILS,
      },
    },
  });

  const summaries = [];

  for (const profile of profiles) {
    summaries.push(await seedUser(prisma, profile));
  }

  const validation = await validateSeed(prisma, summaries);

  console.log("Smart Closet AI seed completed.");
  console.table(
    summaries.map((summary) => ({
      email: summary.email,
      name: summary.name,
      items: summary.itemCount,
      images: summary.imageCount,
    })),
  );
  console.log("Validation summary:", validation);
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
