
import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';

export async function GET(request: Request) {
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

        const agentId = agent.id;

        // Fetch all orders assigned to this delivery agent
        const orders = await sql`
            SELECT 
                o.id,
                o.total_amount,
                o.shipping_address,
                o.status,
                o.created_at,
                o.assigned_at,
                (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) as total_items
            FROM orders o
            WHERE o.assigned_to_delivery_boy_id = ${agentId}
            ORDER BY o.assigned_at DESC NULLS LAST, o.created_at DESC
        `;

        const processedOrders = orders.map((order: any) => {
            let addressStr = 'No address provided';
            if (order.shipping_address) {
                if (typeof order.shipping_address === 'string') {
                    addressStr = order.shipping_address;
                } else if (typeof order.shipping_address === 'object') {
                    const { street, city, state, zip, address_line1 } = order.shipping_address;
                    const parts = [street || address_line1, city, state, zip].filter(Boolean);
                    addressStr = parts.length > 0 ? parts.join(', ') : JSON.stringify(order.shipping_address);
                }
            }

            return {
                id: order.id,
                total_price: order.total_amount,
                delivery_address: addressStr,
                status: order.status,
                created_at: order.created_at,
                assigned_at: order.assigned_at,
                total_items: parseInt(order.total_items) || 0
            };
        });

        return NextResponse.json({ orders: processedOrders });

    } catch (error: any) {
        console.error('Fetch history error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
