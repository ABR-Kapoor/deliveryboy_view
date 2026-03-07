
import { redirect } from 'next/navigation';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import sql from '@/lib/db';
import AuthSync from '@/components/AuthSync';
import Sidebar from './components/Sidebar';

export default async function DeliveryLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // Check authentication
    const { isAuthenticated, getUser } = getKindeServerSession();
    const authenticated = await isAuthenticated();

    if (!authenticated) {
        redirect('/api/auth/login');
    }

    const user = await getUser();

    // Verify user exists in database using postgres.js
    const [dbUser] = await sql`
        SELECT id, is_active
        FROM delivery_agents
        WHERE auth_id = ${user?.id}
    `;

    // Check if user exists
    if (!dbUser) {
        redirect('/unauthorized');
    }

    // Check if account is active
    if (!dbUser.is_active) {
        redirect('/account-suspended');
    }

    return (
        <>
            <AuthSync />
            <div className="min-h-screen p-8">
                <div className="dashboard-container-wrapper">
                    <Sidebar />
                    <main className="delivery-main-integrated">
                        {children}
                    </main>
                </div>
            </div>
        </>
    );
}
