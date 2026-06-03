import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

// Seeds two demo users and a few documents so reviewers can exercise the
// owned-vs-shared and view-vs-edit flows immediately after login.
const prisma = new PrismaClient();

const PASSWORD = "password123";

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const alex = await prisma.user.upsert({
    where: { email: "alex@docflow.app" },
    update: {},
    create: { email: "alex@docflow.app", name: "Alex Rivera", passwordHash },
  });

  const bailey = await prisma.user.upsert({
    where: { email: "bailey@docflow.app" },
    update: {},
    create: { email: "bailey@docflow.app", name: "Bailey Chen", passwordHash },
  });

  // Reset demo documents so re-seeding is deterministic.
  await prisma.document.deleteMany({
    where: { ownerId: { in: [alex.id, bailey.id] } },
  });

  const roadmap = await prisma.document.create({
    data: {
      ownerId: alex.id,
      title: "Q3 Product Roadmap",
      content: `
        <h1>Q3 Product Roadmap</h1>
        <p>Our focus this quarter is <strong>collaboration</strong> and <em>polish</em>.</p>
        <h2>Themes</h2>
        <ul>
          <li>Faster document loading</li>
          <li>Sharing improvements</li>
          <li><u>Mobile</u> editing</li>
        </ul>
        <h2>Milestones</h2>
        <ol>
          <li>Beta sharing rollout</li>
          <li>Comments MVP</li>
          <li>Export to PDF</li>
        </ol>
      `.trim(),
    },
  });

  const notes = await prisma.document.create({
    data: {
      ownerId: alex.id,
      title: "Team Onboarding Notes",
      content:
        "<h2>Welcome!</h2><p>This document is <strong>view only</strong> for collaborators.</p>",
    },
  });

  // Bailey can edit the roadmap and only view the onboarding notes.
  await prisma.documentShare.create({
    data: { documentId: roadmap.id, userId: bailey.id, role: "EDITOR" },
  });
  await prisma.documentShare.create({
    data: { documentId: notes.id, userId: bailey.id, role: "VIEWER" },
  });

  // A document owned by Bailey (shows up only on Bailey's dashboard).
  await prisma.document.create({
    data: {
      ownerId: bailey.id,
      title: "Bailey's Scratchpad",
      content: "<p>Private notes owned by Bailey.</p>",
    },
  });

  console.log("Seed complete:");
  console.log(`  alex@docflow.app   / ${PASSWORD}  (owns 2 docs)`);
  console.log(`  bailey@docflow.app / ${PASSWORD}  (owns 1, shared 2)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
