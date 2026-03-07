
import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';

export async function POST(
    request: Request,
    { params }: { params: Promise<{ orderId: string }> }
) {
    const { orderId } = await params;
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

        if (!orderId) {
            return NextResponse.json({ error: 'Order ID required' }, { status: 400 });
        }

        // Use a transaction to ensure atomicity
        const result = await sql.begin(async (tx) => {
            // 1. Verify order is still 'paid'
            const [order] = await tx`
                SELECT status FROM orders WHERE id = ${orderId} FOR UPDATE
            `;

            if (!order) {
                return { error: 'Order not found', status: 404 };
            }

            if (order.status !== 'paid') {
                return { error: 'Order is no longer available', status: 409 };
            }

            // 2. Update status and assign
            const [updatedOrder] = await tx`
                UPDATE orders
                SET 
                    status = 'ACCEPTED_FOR_DELIVERY',
                    assigned_to_delivery_boy_id = ${agent.id},
                    assigned_at = ${new Date().toISOString()}
                WHERE id = ${orderId} AND status = 'paid'
                RETURNING id
            `;

            if (!updatedOrder) {
                return { error: 'Could not accept order (maybe already taken)', status: 409 };
            }

            return { success: true };
        });

        if (result.error) {
            return NextResponse.json({ error: result.error }, { status: result.status });
        }

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error('Accept order error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
