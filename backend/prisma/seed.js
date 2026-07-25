const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding subscription plans...');

  const plans = [
    {
      name: 'Basic',
      price: 9.00,
      currency: 'USD',
      interval: 'month',
      maxProjects: 1,
      supportTier: 'Email Support',
      features: [
        '1 Active Project',
        'Standard Email Support',
        'Basic Dashboard Analytics',
        'Community Forum Access'
      ],
      isPopular: false,
      stripePriceId: 'price_mock_basic_900'
    },
    {
      name: 'Pro',
      price: 29.00,
      currency: 'USD',
      interval: 'month',
      maxProjects: 10,
      supportTier: 'Priority Support',
      features: [
        '10 Active Projects',
        'Priority Email & Chat Support',
        'Advanced Usage Analytics',
        'Custom Domain Integration',
        'Automated Daily Backups'
      ],
      isPopular: true,
      stripePriceId: 'price_mock_pro_2900'
    },
    {
      name: 'Enterprise',
      price: 99.00,
      currency: 'USD',
      interval: 'month',
      maxProjects: -1, // Unlimited
      supportTier: 'Dedicated Manager',
      features: [
        'Unlimited Active Projects',
        'Dedicated Account Manager',
        '99.99% Guaranteed SLA',
        'Custom Audit Logs & Compliance',
        '24/7 Phone & Email Escalation',
        'Custom SSO & Team Permissions'
      ],
      isPopular: false,
      stripePriceId: 'price_mock_enterprise_9900'
    }
  ];

  for (const planData of plans) {
    const existingPlan = await prisma.plan.findUnique({
      where: { name: planData.name }
    });

    if (!existingPlan) {
      const created = await prisma.plan.create({ data: planData });
      console.log(`Created plan: ${created.name} ($${created.price}/mo)`);
    } else {
      const updated = await prisma.plan.update({
        where: { id: existingPlan.id },
        data: planData
      });
      console.log(`Updated plan: ${updated.name}`);
    }
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
