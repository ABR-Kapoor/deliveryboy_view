
import { NextRequest, NextResponse } from 'next/server';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import sql from '@/lib/db';

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ orderId: string }> }
) {
    try {
        const { getUser } = getKindeServerSession();
        const user = await getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const [agent] = await sql`
            SELECT id FROM delivery_agents WHERE auth_id = ${user.id}
        `;

        if (!agent) {
            return NextResponse.json({ error: 'Agent profile not found' }, { status: 403 });
        }

        const { orderId } = await params;

        // Verify the order is assigned to this agent
        const [order] = await sql`
            SELECT id, assigned_to_delivery_boy_id FROM orders WHERE id = ${orderId}
        `;

        if (!order) {
            return NextResponse.json({ error: 'Order not found' }, { status: 404 });
        }

        if (order.assigned_to_delivery_boy_id !== agent.id) {
            return NextResponse.json({ error: 'Order not assigned to you' }, { status: 403 });
        }

        // Update order status to DELIVERED
        await sql`
            UPDATE orders
            SET 
                status = 'DELIVERED',
                updated_at = ${new Date().toISOString()}
            WHERE id = ${orderId}
        `;

        return NextResponse.json({
            success: true,
            message: 'Order marked as delivered'
        });
    } catch (error: any) {
        console.error('Complete order error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to complete order' },
            { status: 500 }
        );
    }
}
