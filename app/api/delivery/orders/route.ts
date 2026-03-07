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

        const { searchParams } = new URL(request.url);
        const status = searchParams.get('status');

        let queryParams = [];
        let statusFilter = '';

        if (status === 'active') {
            statusFilter = "status IN ('ASSIGNED', 'ACCEPTED_FOR_DELIVERY', 'OUT_FOR_DELIVERY')";
        } else if (status === 'history') {
            statusFilter = "status IN ('DELIVERED', 'CANCELLED', 'REJECTED_BY_DELIVERY')";
        } else if (status === 'new') {
            statusFilter = "status = 'ASSIGNED'";
        }

        const orders = await sql.unsafe(`
            SELECT 
                o.*,
                COALESCE(
                    (
                        SELECT json_agg(
                            json_build_object(
                                'id', oi.id,
                                'order_id', oi.order_id,
                                'medicine_id', oi.medicine_id,
                                'quantity', oi.quantity,
                                'price_at_time', oi.price_at_time,
                                'medicines', (
                                    SELECT row_to_json(m.*)
                                    FROM medicines m
                                    WHERE m.id = oi.medicine_id
                                )
                            )
                        )
                        FROM order_items oi
                        WHERE oi.order_id = o.id
                    ),
                    '[]'::json
                ) as order_items
            FROM orders o
            WHERE o.assigned_to_delivery_boy_id = $1
            ${statusFilter ? 'AND ' + statusFilter : ''}
            ORDER BY o.created_at DESC
        `, [agentRecord.id]);


        return NextResponse.json({ orders: orders || [] });

    } catch (error) {
        console.error('Error fetching orders:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
