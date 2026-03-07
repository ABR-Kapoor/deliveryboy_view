
import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';

export async function GET() {
    try {
        const { getUser } = getKindeServerSession();
        const user = await getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const [agent] = await sql`
            SELECT id, name, email, is_active, created_at
            FROM delivery_agents
            WHERE auth_id = ${user.id}
        `;

        if (!agent) {
            return NextResponse.json({ error: 'Agent profile not found' }, { status: 404 });
        }

        const agentId = agent.id;

        // Fetch statistics using postgres.js
        const [stats] = await sql`
            SELECT
                (SELECT COUNT(*) FROM orders WHERE assigned_to_delivery_boy_id = ${agentId}) as "totalAccepted",
                (SELECT COUNT(*) FROM orders WHERE assigned_to_delivery_boy_id = ${agentId} AND status = 'DELIVERED') as "totalDelivered",
                (SELECT COUNT(*) FROM orders WHERE assigned_to_delivery_boy_id = ${agentId} AND status IN ('ACCEPTED_FOR_DELIVERY', 'OUT_FOR_DELIVERY', 'ASSIGNED', 'PENDING_DELIVERY')) as "activeDeliveries",
                (SELECT COUNT(*) FROM ignored_orders WHERE delivery_boy_id = ${agentId}) as "ignoredCount"
        `;

        return NextResponse.json({
            agent: {
                ...agent,
                stats: {
                    totalAccepted: parseInt(stats.totalAccepted) || 0,
                    totalDelivered: parseInt(stats.totalDelivered) || 0,
                    activeDeliveries: parseInt(stats.activeDeliveries) || 0,
                    ignoredCount: parseInt(stats.ignoredCount) || 0
                }
            }
        });

    } catch (error: any) {
        console.error('Fetch profile error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
