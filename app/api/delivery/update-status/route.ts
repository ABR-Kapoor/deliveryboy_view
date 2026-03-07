import { NextResponse } from 'next/server';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import sql from '@/lib/db';

export async function POST(request: Request) {
    try {
        const { getUser, isAuthenticated } = getKindeServerSession();
        if (!(await isAuthenticated())) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        const kindeUser = await getUser();
        if (!kindeUser) return NextResponse.json({ error: 'User not found' }, { status: 404 });

        const { status, orderId } = await request.json();

        const validStatuses = ['ACCEPTED_FOR_DELIVERY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'REJECTED_BY_DELIVERY'];
        if (!validStatuses.includes(status)) {
            return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
        }

        const [userRecord] = await sql`SELECT uid, role FROM users WHERE auth_id = ${kindeUser.id}`;
        if (!userRecord || userRecord.role !== 'delivery_boy') return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

        const [agentRecord] = await sql`SELECT id FROM delivery_agents WHERE uid = ${userRecord.uid}`;
        if (!agentRecord) return NextResponse.json({ error: 'Agent not found' }, { status: 404 });

        const [order] = await sql`SELECT id, status FROM orders WHERE id = ${orderId} AND assigned_to_delivery_boy_id = ${agentRecord.id}`;

        if (!order) {
            return NextResponse.json({ error: 'Order not found or not assigned to you' }, { status: 404 });
        }

        const updates: any = { status, updated_at: new Date().toISOString() };

        if (status === 'ACCEPTED_FOR_DELIVERY') {
            updates.accepted_at = new Date().toISOString();
        } else if (status === 'DELIVERED') {
            updates.delivered_at = new Date().toISOString();
        }

        await sql`UPDATE orders SET ${sql(updates)} WHERE id = ${orderId}`;

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error('Error updating status:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
