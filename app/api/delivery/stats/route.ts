import { NextResponse } from 'next/server';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import sql from '@/lib/db';

export async function GET(request: Request) {
    try {
        const { getUser, isAuthenticated } = getKindeServerSession();

        if (!(await isAuthenticated())) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        const kindeUser = await getUser();

        if (!kindeUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const [userRecord] = await sql`SELECT uid, role FROM users WHERE auth_id = ${kindeUser.id}`;

        if (!userRecord || userRecord.role !== 'delivery_boy') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        const [agentRecord] = await sql`SELECT id FROM delivery_agents WHERE uid = ${userRecord.uid}`;

        if (!agentRecord) {
            return NextResponse.json({ error: 'Delivery agent profile not found' }, { status: 404 });
        }

        const orders = await sql`SELECT id, status FROM orders WHERE assigned_to_delivery_boy_id = ${agentRecord.id}`;

        const stats = { accepted: 0, delivered: 0, ignored: 0, total: orders?.length || 0 };

        (orders || []).forEach((order: any) => {
            const status = order.status;
            if (['ACCEPTED_FOR_DELIVERY', 'OUT_FOR_DELIVERY'].includes(status)) {
                stats.accepted++;
            } else if (status === 'DELIVERED') {
                stats.delivered++;
            } else if (status === 'REJECTED_BY_DELIVERY') {
                stats.ignored++;
            }
        });

        return NextResponse.json({ stats });

    } catch (error) {
        console.error('Error fetching stats:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
