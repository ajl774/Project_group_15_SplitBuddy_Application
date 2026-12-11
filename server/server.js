import "dotenv/config";
import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import cors from 'cors';
import bcrypt from "bcrypt";

const app = express();


// Database connection setup

const split = new pg.Client({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT)
});


//database schema:
    // Users table: user_id [PK] (int), full_name (varchar(255)), email (varchar(255)), username (varchar(255)), password (varchar(255))
    // Expenses table: expense_id [PK] (int), user_id [FK] (int), group_id [FK] (int), amount (numeric(10,2)), description (varchar(255)), date (date), type (varchar(255))
    // Members table: user_id [PK][FK] (int), group_1 [FK] (int), group_2 [FK] (int), group_3 [FK] (int), group_4 [FK] (int), group_5 [FK] (int)
    // Groups table: group_id [PK] (int), name (varchar(255)), created_by [FK] (int) 
        //*Each member can belong to up to 5 groups
        //*Each expense can be associated with a group or not (group_id can be null)
    //Expense splits table: split_id [PK] (int), expense_id [FK] (int), user_id [FK] (int), user_total (numeric(10,2)), user_paid (numeric(10,2)), split_type (int))
        //*split_type: 0 = even, 1 = percentage, 2 = exact_value
    //Payments table: expense_id [PK][FK] (int), total_amount (numeric(10,2)), total_paid (numeric(10,2)), due_date (date), status (varchar(255))
        //status: pending, paid, overdue 

//How to connect to the database:
    // copy the splitData file
    // open pgAdmin
    // create a new database
    // right click on it, select restore
    // select the splitData file to restore
    // run Database/migration.sql with the Query Tool
    // set the connection values in server/.env (see README.md)
        
    

const port = process.env.PORT || 5000;
console.log("DEBUG - Server port:", port);


async function startServer() {
    try {
        await split.connect();

        console.log("Connected to SplitBuddy PostgreSQL database!");

        app.listen(port, () => {
            console.log(`Server running on port ${port}.`);
        });

    } catch (err) {
        console.error("Database connection failed:", err.message);
        process.exit(1);
    }
}
app.use(cors()); 
app.use(express.json());
app.use(express.static('public'));


app.use(bodyParser.urlencoded({ extended: true}));
// Search registered users to add them to groups
app.get("/api/users/search", async (req, res) => {
    try {
        const search = String(req.query.q || "").trim();
        const excludeUserId = Number(req.query.exclude_user_id);

        if (search.length < 2) {
            return res.status(200).json([]);
        }

        const result = await split.query(
            `SELECT user_id, full_name, username, email
             FROM users
             WHERE (
                 full_name ILIKE $1
                 OR username ILIKE $1
                 OR email ILIKE $1
             )
             AND ($2::int IS NULL OR user_id <> $2)
             ORDER BY full_name
             LIMIT 20`,
            [
                `%${search}%`,
                Number.isInteger(excludeUserId) && excludeUserId > 0
                    ? excludeUserId
                    : null
            ]
        );

        return res.status(200).json(result.rows);
    } catch (err) {
        console.error("Search users error:", err.message);
        return res.status(500).json({
            error: "Unable to search registered users."
        });
    }
});


// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

// Register a new user
app.post("/api/auth/signup", async (req, res) => {
    const { name, email, username, password } = req.body;

    if (!name?.trim() || !email?.trim() || !username?.trim() || !password) {
        return res.status(400).json({
            error: "Please fill in all required fields."
        });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({
        error: "Please enter a valid email address."
    });
}

    if (password.length < 8) {
        return res.status(400).json({
            error: "Password must be at least 8 characters."
        });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim();

    try {
        // Check whether the username or email already exists
        const existingUser = await split.query(
            `SELECT user_id
             FROM users
             WHERE LOWER(username) = LOWER($1)
                OR LOWER(email) = LOWER($2)`,
            [normalizedUsername, normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                error: "That username or email is already registered."
            });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Start a database transaction
        await split.query("BEGIN");

        try {
            // Create the user
            const result = await split.query(
                `INSERT INTO users (full_name, email, username, password)
                 VALUES ($1, $2, $3, $4)
                 RETURNING user_id, full_name, email, username`,
                [name.trim(), normalizedEmail, normalizedUsername, hashedPassword]
            );

            const newUser = result.rows[0];

            // Create an empty members record
            await split.query(
                "INSERT INTO members (user_id) VALUES ($1)",
                [newUser.user_id]
            );

            await split.query("COMMIT");

            return res.status(201).json({
                message: "Account created successfully.",
                user: {
                    id: newUser.user_id,
                    name: newUser.full_name,
                    email: newUser.email
                }
            });

        } catch (err) {
            await split.query("ROLLBACK");
            throw err;
        }

    } catch (err) {
        console.error("Signup error:", err.message);

        if (err.code === "23505") {
            return res.status(409).json({
                error: "That username or email is already registered."
            });
        }

        return res.status(500).json({
            error: "Unable to create your account."
        });
    }
});


// Log in an existing user
app.post("/api/auth/login", async (req, res) => {
    const { username, password } = req.body;

    if (!username?.trim() || !password) {
        return res.status(400).json({
            error: "Please enter your username and password."
        });
    }

    try {
        // Find the account using its username
        const result = await split.query(
            `SELECT user_id, full_name, email, password
             FROM users
             WHERE LOWER(username) = LOWER($1)`,
            [username.trim()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: "Incorrect username or password."
            });
        }

        const account = result.rows[0];

        // Compare submitted password against the stored hash
        const passwordMatches = await bcrypt.compare(
            password,
            account.password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                error: "Incorrect username or password."
            });
        }

        return res.status(200).json({
            message: "Login successful.",
            user: {
                id: account.user_id,
                name: account.full_name,
                email: account.email
            }
        });

    } catch (err) {
        console.error("Login error:", err.message);

        return res.status(500).json({
            error: "Unable to log in."
        });
    }
});


// Function to get expenses for a specific user including group expenses they are added in.
async function getExpenses(user_id) {
    const results = await split.query(
        'SELECT * FROM expenses WHERE user_id = $1',
        [user_id]
    );

    const expensesById = new Map(
        results.rows.map(expense => [expense.expense_id, expense])
    );

    const userGroups = await getGroupIdsByUser(user_id);

    for (const groupId of userGroups) {
        const groupExpenses = await getExpensesByGroup(groupId);
        for (const expense of groupExpenses) {
            expensesById.set(expense.expense_id, expense);
        }
    }

    return [...expensesById.values()];
}

//returns a list of group ids corresponding to a user
    //group ids are stored in the members table under group_1, group_2, etc.
async function getGroupIdsByUser(user_id) {
    
    const results = await split.query('SELECT * FROM members WHERE user_id = $1', [user_id]);

    if (results.rows.length > 0) {
        const groupIds = [];
        for (let i = 1; i <= 5; i++) {
            const groupId = results.rows[0][`group_${i}`];
            if (groupId !== null) {
                groupIds.push(groupId);
            }
        }
        return groupIds;
    }
    return []; 
}

// Function to get expenses for a specific group
async function getExpensesByGroup(group_id) {
    const results = await split.query('SELECT * FROM expenses WHERE group_id = $1', [group_id]);

    if (results.rows.length > 0) {
        return results.rows;
    }
    return []; 
}


// Function to get members for a specific group
async function getMembersByGroup(group_id) {
    const results = await split.query('SELECT * FROM members WHERE group_1 = $1 OR group_2 = $1 OR group_3 = $1 OR group_4 = $1 OR group_5 = $1', [group_id]);

    if (results.rows.length > 0) {
        const memberIds = [];
        for (const row of results.rows) {
            memberIds.push(row.user_id);
        }
        return memberIds;
    }
    return []; 
}

// Function to get groups for a specific user
async function getGroups(user_id) {
    const groupIds = await getGroupIdsByUser(user_id);
    if (groupIds.length === 0) {
        return [];
    }
    const results = await split.query('SELECT * FROM groups WHERE group_id = ANY($1)', [groupIds]);
    return results.rows;
}

// Function to add an expense
async function addExpense(user_id, amount, date, description, type, group_id = null) {
    const results = await split.query(
        'INSERT INTO expenses (user_id, amount, date, description, type, group_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
        [user_id, amount, date, description, type, group_id]
    );
    return results.rows[0];
}



// ==========================================
// BILL SPLITTING DATABASE FUNCTIONS
// ==========================================

// Create or replace expense splits
async function createExpenseSplits(expense_id, split_type, participants) {

    const expenseResult = await split.query(
        "SELECT expense_id, amount FROM expenses WHERE expense_id = $1",
        [expense_id]
    );

    if (expenseResult.rows.length === 0) {
        throw new Error("Expense not found.");
    }

    const expenseAmount = Number(expenseResult.rows[0].amount);

    if (!Array.isArray(participants) || participants.length === 0) {
        throw new Error("At least one participant is required.");
    }

    if (![0, 1, 2].includes(split_type)) {
        throw new Error("Invalid split type.");
    }

    const userIds = participants.map(p => Number(p.user_id));

    if (userIds.some(id => !Number.isInteger(id) || id <= 0) ||
        new Set(userIds).size !== userIds.length) {
        throw new Error("Invalid or duplicate participant IDs.");
    }

    const users = await split.query(
        "SELECT user_id FROM users WHERE user_id = ANY($1)",
        [userIds]
    );

    if (users.rows.length !== userIds.length) {
        throw new Error("One or more participants do not exist.");
    }

    const toCents = value => Math.round(value * 100);
    const totalCents = toCents(expenseAmount);
    let shares = [];

    // Equal split
    if (split_type === 0) {
        const baseShare = Math.floor(totalCents / participants.length);
        let remainder = totalCents - baseShare * participants.length;

        shares = participants.map(p => {
            const extra = remainder > 0 ? 1 : 0;
            remainder -= extra;

            return {
                user_id: Number(p.user_id),
                user_total: (baseShare + extra) / 100
            };
        });
    }

    // Percentage split
    else if (split_type === 1) {
        const percentages = participants.map(p => Number(p.percentage));

        if (percentages.some(p => !Number.isFinite(p) || p < 0 || p > 100) ||
            Math.abs(percentages.reduce((a, b) => a + b, 0) - 100) > 0.000001) {
            throw new Error("Percentages must add up to 100.");
        }

        const rawShares = percentages.map(percentage =>
    totalCents * percentage / 100
);

const roundedShares = rawShares.map(Math.floor);

let remainder = totalCents - roundedShares.reduce(
    (total, amount) => total + amount,
    0
);

const sortedIndexes = rawShares
    .map((amount, index) => ({
        index,
        fraction: amount - Math.floor(amount)
    }))
    .sort((a, b) => b.fraction - a.fraction);

    for (let i = 0; i < remainder; i++) {
    roundedShares[sortedIndexes[i].index]++;
}

shares = participants.map((p, index) => ({
    user_id: Number(p.user_id),
    user_total: roundedShares[index] / 100
}));
}

    // Exact-value split
    else if (split_type === 2) {
        shares = participants.map(p => {
            const amount = Number(p.amount);

            if (!Number.isFinite(amount) || amount < 0) {
                throw new Error("Invalid participant amount.");
            }

            return {
                user_id: Number(p.user_id),
                user_total: toCents(amount) / 100
            };
        });

        const allocated = shares.reduce(
            (total, share) => total + toCents(share.user_total), 0
        );

        if (allocated !== totalCents) {
            throw new Error("Exact shares must add up to the expense total.");
        }
    }

    // Replace existing splits
    await split.query(
        "DELETE FROM expense_splits WHERE expense_id = $1",
        [expense_id]
    );

    for (const share of shares) {
        await split.query(
            `INSERT INTO expense_splits
                (expense_id, user_id, user_total, user_paid, split_type)
             VALUES ($1, $2, $3, 0, $4)`,
            [expense_id, share.user_id, share.user_total, split_type]
        );
    }

    // Initialize overall payment tracking
    await split.query(
        `INSERT INTO payments
            (expense_id, total_amount, total_paid, due_date, status)
         VALUES ($1, $2, 0, NULL, 'pending')
         ON CONFLICT (expense_id)
         DO UPDATE SET
            total_amount = EXCLUDED.total_amount`,
        [expense_id, expenseAmount]
    );

    return shares;
}


// Retrieve splits for an expense
async function getExpenseSplits(expense_id) {
    const result = await split.query(
        `SELECT
            es.split_id,
            es.expense_id,
            es.user_id,
            u.username,
            u.full_name,
            es.user_total,
            es.user_paid,
            es.split_type,
            (es.user_total - es.user_paid) AS remaining_balance
         FROM expense_splits es
         JOIN users u ON es.user_id = u.user_id
         WHERE es.expense_id = $1
         ORDER BY es.user_id`,
        [expense_id]
    );

    return result.rows;
}

// ==========================================
// PAYMENT TRACKING DATABASE FUNCTIONS
// ==========================================

// Record a payment from a group member
async function recordPayment(expense_id, user_id, amount) {
    const paymentAmount = Math.round(amount * 100) / 100;

    const result = await split.query(
        `UPDATE expense_splits
         SET user_paid = user_paid + $3
         WHERE expense_id = $1
           AND user_id = $2
           AND user_paid + $3 <= user_total
         RETURNING *`,
        [expense_id, user_id, paymentAmount]
    );

    if (result.rows.length === 0) {
        throw new Error(
            "Invalid payment, split not found, or payment exceeds remaining balance."
        );
    }

    const summary = await split.query(
        `SELECT
            COALESCE(SUM(user_total), 0) AS total_amount,
            COALESCE(SUM(user_paid), 0) AS total_paid
         FROM expense_splits
         WHERE expense_id = $1`,
        [expense_id]
    );

    const totalAmount = Number(summary.rows[0].total_amount);
    const totalPaid = Number(summary.rows[0].total_paid);

    const dueDateResult = await split.query(
        `SELECT due_date, due_date < CURRENT_DATE AS is_overdue
         FROM payments
         WHERE expense_id = $1`,
        [expense_id]
    );

    const isOverdue = dueDateResult.rows[0]?.is_overdue;
    const status = totalPaid >= totalAmount
        ? "paid"
        : isOverdue
            ? "overdue"
            : "pending";

    await split.query(
        `UPDATE payments
         SET total_paid = $2,
             status = $3
         WHERE expense_id = $1`,
        [expense_id, totalPaid, status]
    );

    return {
        member_payment: result.rows[0],
        total_amount: totalAmount,
        total_paid: totalPaid,
        remaining_balance: Math.max(0, totalAmount - totalPaid),
        status
    };
}


// Retrieve payment information
async function getPaymentDetails(expense_id) {
    const result = await split.query(
        `SELECT
            p.expense_id,
            p.total_amount,
            p.total_paid,
            (p.total_amount - p.total_paid) AS remaining_balance,
            p.due_date,
            p.status
         FROM payments p
         WHERE p.expense_id = $1`,
        [expense_id]
    );

    return result.rows[0] || null;
}


// Update payment due date
async function updatePaymentDueDate(expense_id, due_date) {
    const result = await split.query(
        `UPDATE payments
         SET due_date = $2
         WHERE expense_id = $1
         RETURNING *`,
        [expense_id, due_date]
    );

    return result.rows[0] || null;
}

// ==========================================
// NOTIFICATION DATABASE FUNCTIONS
// ==========================================

// Create an in-app notification
async function createNotification(user_id, expense_id, type, message) {
    const result = await split.query(
        `INSERT INTO notifications
            (user_id, expense_id, notification_type, message)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [user_id, expense_id, type, message]
    );

    return result.rows[0];
}


// Retrieve notifications for a user
async function getNotifications(user_id) {
    const result = await split.query(
        `SELECT *
         FROM notifications
         WHERE user_id = $1
         ORDER BY created_at DESC`,
        [user_id]
    );

    return result.rows;
}


// Mark a notification as read
async function markNotificationRead(notification_id, user_id) {
    const result = await split.query(
        `UPDATE notifications
         SET is_read = TRUE
         WHERE notification_id = $1
           AND user_id = $2
         RETURNING *`,
        [notification_id, user_id]
    );

    return result.rows[0] || null;
}


// Notify all members of an expense
async function notifyExpenseMembers(expense_id, type, message) {
    const result = await split.query(
        `SELECT DISTINCT user_id
         FROM expense_splits
         WHERE expense_id = $1`,
        [expense_id]
    );

    const notifications = [];

    for (const member of result.rows) {
        notifications.push(
            await createNotification(
                member.user_id,
                expense_id,
                type,
                message
            )
        );
    }

    return notifications;
}

// ==========================================
// DEBT SETTLEMENT DATABASE FUNCTION
// ==========================================


async function settleExpenseDebt(expense_id, user_id) {
    const current = await split.query(
        `SELECT user_total, user_paid
         FROM expense_splits
         WHERE expense_id = $1 AND user_id = $2
         FOR UPDATE`,
        [expense_id, user_id]
    );

    if (current.rows.length === 0) {
        throw new Error("No debt found for this user.");
    }

    const remaining =
        Number(current.rows[0].user_total) -
        Number(current.rows[0].user_paid);

    if (remaining <= 0) {
        throw new Error("No outstanding debt found for this user.");
    }

    await split.query(
        `UPDATE expense_splits
         SET user_paid = user_total
         WHERE expense_id = $1 AND user_id = $2`,
        [expense_id, user_id]
    );

    const summary = await split.query(
        `SELECT
            SUM(user_total) AS total_amount,
            SUM(user_paid) AS total_paid
         FROM expense_splits
         WHERE expense_id = $1`,
        [expense_id]
    );

    const totalAmount = Number(summary.rows[0].total_amount);
    const totalPaid = Number(summary.rows[0].total_paid);

    
    const payment = await split.query(
        `UPDATE payments
         SET total_amount = $2::numeric,
             total_paid = $3::numeric,
             status = CASE
                 WHEN $3::numeric >= $2::numeric THEN 'paid'
                 WHEN due_date < CURRENT_DATE THEN 'overdue'
                 ELSE 'pending'
             END
         WHERE expense_id = $1
         RETURNING *`,
        [expense_id, totalAmount, totalPaid]
    );


    if (payment.rows.length === 0) {
        throw new Error("Payment record not found.");
    }

    return {
        expense_id,
        user_id,
        amount_paid: remaining,
        total_amount: totalAmount,
        total_paid: totalPaid,
        remaining_balance: Math.max(totalAmount - totalPaid, 0),
        status: payment.rows[0].status
    };
}


// ==========================================
// OVERDUE PAYMENT FUNCTIONS
// ==========================================

async function updateOverduePayments() {
    const result = await split.query(
        `UPDATE payments
         SET status = 'overdue'
         WHERE due_date < CURRENT_DATE
           AND total_paid < total_amount
           AND status <> 'overdue'
         RETURNING expense_id`
    );

    return result.rows;
}


async function getOverduePayments(user_id) {
    const result = await split.query(
        `SELECT
            e.expense_id,
            e.description,
            e.date,
            p.total_amount,
            p.total_paid,
            p.due_date,
            p.status,
            es.user_total,
            es.user_paid,
            (es.user_total - es.user_paid) AS individual_outstanding
         FROM expense_splits es
         JOIN expenses e ON e.expense_id = es.expense_id
         JOIN payments p ON p.expense_id = e.expense_id
         WHERE es.user_id = $1
           AND p.due_date < CURRENT_DATE
           AND p.total_paid < p.total_amount
           AND es.user_paid < es.user_total
         ORDER BY p.due_date ASC`,
        [user_id]
    );

    return result.rows;
}

// ==========================================
// FINANCIAL REPORT DATABASE FUNCTION
// ==========================================

async function getFinancialSummary(user_id) {
    const expenses = await getExpenses(user_id);
    const expenseIds = expenses.map(e => e.expense_id);

    const userBalances = await split.query(
        `SELECT
            COALESCE(SUM(user_total), 0) AS user_owed,
            COALESCE(SUM(user_paid), 0) AS user_paid
         FROM expense_splits
         WHERE user_id = $1`,
        [user_id]
    );

    let groupTotal = 0;
    let groupPaid = 0;

    if (expenseIds.length > 0) {
        const groupBalances = await split.query(
            `SELECT
                COALESCE(SUM(total_amount), 0) AS total_amount,
                COALESCE(SUM(total_paid), 0) AS total_paid
             FROM payments
             WHERE expense_id = ANY($1)`,
            [expenseIds]
        );

        groupTotal = Number(groupBalances.rows[0].total_amount);
        groupPaid = Number(groupBalances.rows[0].total_paid);
    }

    const userOwed = Number(userBalances.rows[0].user_owed);
    const userPaid = Number(userBalances.rows[0].user_paid);

    return {
        total_expenses: expenses.length,
        group_expense_amount: expenses.reduce(
            (total, expense) => total + Number(expense.amount), 0
        ),
        group_total_tracked: groupTotal,
        group_total_paid: groupPaid,
        group_outstanding: Math.max(groupTotal - groupPaid, 0),
        user_owed: userOwed,
        user_paid: userPaid,
        user_outstanding: Math.max(userOwed - userPaid, 0)
    };
}


// ==========================================
// GROUP MANAGEMENT DATABASE FUNCTIONS
// ==========================================

// Create a group and add its creator as a member
async function addGroup(creator, name) {
    const results = await split.query(
        `INSERT INTO groups (creator, name)
         VALUES ($1, $2)
         RETURNING *`,
        [creator, name]
    );

    await addUserToGroup(creator, results.rows[0].group_id);

    return results.rows[0];
}


// Add a user to a group (maximum 5 groups per user)
async function addUserToGroup(user_id, group_id) {
    const user = await split.query(
        "SELECT user_id FROM users WHERE user_id = $1",
        [user_id]
    );

    if (user.rows.length === 0) {
        throw new Error("User not found.");
    }

    const group = await split.query(
        "SELECT group_id FROM groups WHERE group_id = $1",
        [group_id]
    );

    if (group.rows.length === 0) {
        throw new Error("Group not found.");
    }

    // Ensure the user has a membership record
    await split.query(
        `INSERT INTO members (user_id)
         VALUES ($1)
         ON CONFLICT (user_id) DO NOTHING`,
        [user_id]
    );

    const result = await split.query(
        "SELECT * FROM members WHERE user_id = $1",
        [user_id]
    );

    const member = result.rows[0];
    const slots = ["group_1", "group_2", "group_3", "group_4", "group_5"];

    // Prevent duplicate membership
    if (slots.some(slot => Number(member[slot]) === Number(group_id))) {
        throw new Error("User is already in this group.");
    }

    // Find the first available group slot
    const availableSlot = slots.find(slot => member[slot] === null);

    if (!availableSlot) {
        throw new Error("User is already in 5 groups.");
    }

    const updated = await split.query(
        `UPDATE members
         SET ${availableSlot} = $2
         WHERE user_id = $1 AND ${availableSlot} IS NULL
         RETURNING *`,
        [user_id, group_id]
    );

    if (updated.rows.length === 0) {
        throw new Error("Unable to add user to group. Please try again.");
    }

    return updated.rows[0];
}


// Remove a user from a group
async function removeUserFromGroup(user_id, group_id) {
    const result = await split.query(
        `UPDATE members
         SET
             group_1 = CASE WHEN group_1 = $2 THEN NULL ELSE group_1 END,
             group_2 = CASE WHEN group_2 = $2 THEN NULL ELSE group_2 END,
             group_3 = CASE WHEN group_3 = $2 THEN NULL ELSE group_3 END,
             group_4 = CASE WHEN group_4 = $2 THEN NULL ELSE group_4 END,
             group_5 = CASE WHEN group_5 = $2 THEN NULL ELSE group_5 END
         WHERE user_id = $1
           AND (
               group_1 = $2 OR
               group_2 = $2 OR
               group_3 = $2 OR
               group_4 = $2 OR
               group_5 = $2
           )
         RETURNING *`,
        [user_id, group_id]
    );

    if (result.rows.length === 0) {
        throw new Error("User is not in this group.");
    }

    return result.rows[0];
}



async function getPaymentHistory(user_id) {
    const results = await split.query(
        `SELECT
             e.expense_id,
             e.description,
             e.date,
             e.group_id,
             e.user_id AS paid_by_user_id,
             es.user_total,
             es.user_paid,
             p.total_amount,
             p.total_paid,
             p.due_date,
             p.status
         FROM expense_splits es
         JOIN expenses e ON e.expense_id = es.expense_id
         JOIN payments p ON p.expense_id = es.expense_id
         WHERE es.user_id = $1
         ORDER BY e.date DESC, e.expense_id DESC`,
        [user_id]
    );

    return results.rows.map(payment => {
        const userTotal = Number(payment.user_total);
        const userPaid = Number(payment.user_paid);

        return {
            expense_id: payment.expense_id,
            description: payment.description,
            date: payment.date,
            group_id: payment.group_id,
            paid_by_user_id: payment.paid_by_user_id,
            user_total: userTotal,
            user_paid: userPaid,
            outstanding: Math.max(userTotal - userPaid, 0),
            total_amount: Number(payment.total_amount),
            total_paid: Number(payment.total_paid),
            due_date: payment.due_date,
            status: payment.status
        };
    });
}



/*
async function sendReminderEmail(user_id, expense_id) {
    const userResult = await split.query(
        `SELECT email, full_name
        FROM users
         WHERE user_id = $1`,
        [user_id]
    );

    if (userResult.rows.length === 0) {
        throw new Error('User not found');
    }

    const expenseResult = await split.query(
        `SELECT description, total_amount
         FROM expenses
         WHERE expense_id = $1`,
        [expense_id]
    );

    if (expenseResult.rows.length === 0) {
        throw new Error('Expense not found');
    }

    // Implementation for sending reminder email

}
*/

// ==========================================
// EXPENSE API ROUTES
// ==========================================

// Get expenses for a specific user
app.get("/api/expenses/:user_id", async (req, res) => {
    try {
        const user_id = Number(req.params.user_id);

        if (!Number.isInteger(user_id) || user_id <= 0) {
            return res.status(400).json({ error: "Invalid user ID." });
        }

        const expenses = await getExpenses(user_id);

        return res.status(200).json(expenses);

    } catch (err) {
        console.error("Get expenses error:", err.message);
        return res.status(500).json({ error: "Unable to retrieve expenses." });
    }
});


// Create a new expense
app.post("/api/expenses", async (req, res) => {
    try {
        const { user_id, amount, date, description, type, group_id } = req.body;

        if (!Number.isInteger(Number(user_id)) || Number(user_id) <= 0 ||
            !Number.isFinite(Number(amount)) || Number(amount) <= 0 ||
            !date || !description?.trim() || !type?.trim()) {
            return res.status(400).json({ error: "Please provide valid expense information." });
        }

        const expense = await addExpense(
            Number(user_id),
            Number(amount),
            date,
            description.trim(),
            type.trim(),
            group_id ?? null
        );

        return res.status(201).json({
            message: "Expense created successfully.",
            expense
        });

    } catch (err) {
        console.error("Create expense error:", err.message);
        return res.status(500).json({ error: "Unable to create expense." });
    }
});


// Update an existing expense
app.put("/api/expenses/:id", async (req, res) => {
    try {
        const expenseId = Number(req.params.id);
        const { user_id, amount, date, description, type, group_id } = req.body;

        if (!Number.isInteger(expenseId) || expenseId <= 0 ||
            !Number.isInteger(Number(user_id)) || Number(user_id) <= 0 ||
            !Number.isFinite(Number(amount)) || Number(amount) <= 0 ||
            !date || !description?.trim() || !type?.trim()) {
            return res.status(400).json({
                error: "Please provide valid expense information."
            });
        }

        const result = await split.query(
            `UPDATE expenses
             SET amount = $1,
                 date = $2,
                 description = $3,
                 type = $4,
                 group_id = $5
             WHERE expense_id = $6 AND user_id = $7
             RETURNING *`,
            [
                Number(amount),
                date,
                description.trim(),
                type.trim(),
                group_id ?? null,
                expenseId,
                Number(user_id)
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Expense not found."
            });
        }

        return res.status(200).json({
            message: "Expense updated successfully.",
            expense: result.rows[0]
        });

    } catch (err) {
        console.error("Update expense error:", err.message);
        return res.status(500).json({
            error: "Unable to update expense."
        });
    }
});

app.delete("/api/expenses/:id", async (req, res) => {
    try {
        const expenseId = Number(req.params.id);
        const { user_id } = req.body;

        if (!Number.isInteger(expenseId) || expenseId <= 0 ||
            !Number.isInteger(Number(user_id)) || Number(user_id) <= 0) {
            return res.status(400).json({
                error: "Invalid expense or user ID."
            });
        }

        const result = await split.query(
            `DELETE FROM expenses
             WHERE expense_id = $1 AND user_id = $2
             RETURNING *`,
            [expenseId, Number(user_id)]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Expense not found."
            });
        }

        return res.status(200).json({
            message: "Expense deleted successfully.",
            expense: result.rows[0]
        });

    } catch (err) {
        console.error("Delete expense error:", err.message);
        return res.status(500).json({
            error: "Unable to delete expense."
        });
    }
});



// ==========================================
// GROUP MANAGEMENT API ROUTES
// ==========================================


// Create a new group
app.post("/api/groups", async (req, res) => {
    try {
        const { creator, name } = req.body;
        const creatorId = Number(creator);

        if (!Number.isInteger(creatorId) || creatorId <= 0 ||
            typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                error: "Please provide a valid creator ID and group name."
            });
        }

        await split.query("BEGIN");

        try {
            const group = await addGroup(creatorId, name.trim());

            await split.query("COMMIT");

            return res.status(201).json({
                message: "Group created successfully.",
                group
            });

        } catch (err) {
            await split.query("ROLLBACK");
            throw err;
        }

    } catch (err) {
        console.error("Create group error:", err.message);

        return res.status(500).json({
            error: "Unable to create group."
        });
    }
});


// Retrieve all groups belonging to a user
app.get("/api/groups/:user_id", async (req, res) => {
    try {
        const userId = Number(req.params.user_id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                error: "Invalid user ID."
            });
        }

        const groups = await getGroups(userId);

        return res.status(200).json(groups);

    } catch (err) {
        console.error("Get groups error:", err.message);

        return res.status(500).json({
            error: "Unable to retrieve groups."
        });
    }
});


// Retrieve all members belonging to a group
app.get("/api/groups/:group_id/members", async (req, res) => {
    try {
        const groupId = Number(req.params.group_id);

        if (!Number.isInteger(groupId) || groupId <= 0) {
            return res.status(400).json({
                error: "Invalid group ID."
            });
        }

        const group = await split.query(
            "SELECT * FROM groups WHERE group_id = $1",
            [groupId]
        );

        if (group.rows.length === 0) {
            return res.status(404).json({
                error: "Group not found."
            });
        }

        const members = await getMembersByGroup(groupId);

        if (members.length === 0) {
            return res.status(200).json([]);
        }

        const result = await split.query(
            `SELECT user_id, full_name, username, email
             FROM users
             WHERE user_id = ANY($1)
             ORDER BY user_id`,
            [members]
        );

        return res.status(200).json(result.rows);

    } catch (err) {
        console.error("Get group members error:", err.message);

        return res.status(500).json({
            error: "Unable to retrieve group members."
        });
    }
});


// Add a member to an existing group
app.post("/api/groups/:group_id/members", async (req, res) => {
    try {
        const groupId = Number(req.params.group_id);
        const userId = Number(req.body.user_id);

        if (!Number.isInteger(groupId) || groupId <= 0 ||
            !Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                error: "Please provide valid group and user IDs."
            });
        }

        const membership = await addUserToGroup(userId, groupId);

        return res.status(201).json({
            message: "User added to group successfully.",
            membership
        });

    } catch (err) {
        console.error("Add group member error:", err.message);

        if (
            err.message === "User not found." ||
            err.message === "Group not found."
        ) {
            return res.status(404).json({ error: err.message });
        }

        if (
            err.message === "User is already in this group." ||
            err.message === "User is already in 5 groups."
        ) {
            return res.status(409).json({ error: err.message });
        }

        return res.status(500).json({
            error: "Unable to add user to group."
        });
    }
});


// Remove a member from a group
app.delete("/api/groups/:group_id/members/:user_id", async (req, res) => {
    try {
        const groupId = Number(req.params.group_id);
        const userId = Number(req.params.user_id);

        if (!Number.isInteger(groupId) || groupId <= 0 ||
            !Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                error: "Invalid group or user ID."
            });
        }

        const membership = await removeUserFromGroup(userId, groupId);

        return res.status(200).json({
            message: "User removed from group successfully.",
            membership
        });

    } catch (err) {
        console.error("Remove group member error:", err.message);

        if (err.message === "User is not in this group.") {
            return res.status(404).json({ error: err.message });
        }

        return res.status(500).json({
            error: "Unable to remove user from group."
        });
    }
});

// ==========================================
// BILL SPLITTING API ROUTES
// ==========================================


// Create or update expense splits

app.post("/api/expenses/:expense_id/splits", async (req, res) => {
    try {
        const expenseId = Number(req.params.expense_id);
        const splitType = Number(req.body.split_type);
        const { participants } = req.body;

        if (!Number.isInteger(expenseId) || expenseId <= 0) {
            return res.status(400).json({
                error: "Invalid expense ID."
            });
        }

        await split.query("BEGIN");

        try {
            const shares = await createExpenseSplits(
                expenseId,
                splitType,
                participants
            );

            // Notify everyone involved in the expense
            await notifyExpenseMembers(
                expenseId,
                "expense",
                "A new expense has been shared with you."
            );

            await split.query("COMMIT");

            return res.status(201).json({
                message: "Expense splits created successfully.",
                expense_id: expenseId,
                split_type: splitType,
                splits: shares
            });

        } catch (err) {
            await split.query("ROLLBACK");
            throw err;
        }

    } catch (err) {
        console.error("Create expense splits error:", err.message);

        if (err.message === "Expense not found.") {
            return res.status(404).json({ error: err.message });
        }

        if (
            err.message.includes("participant") ||
            err.message.includes("split type") ||
            err.message.includes("Percentages") ||
            err.message.includes("Exact shares") ||
            err.message.includes("Invalid")
        ) {
            return res.status(400).json({ error: err.message });
        }

        return res.status(500).json({
            error: "Unable to create expense splits."
        });
    }
});



// Retrieve expense splits
app.get("/api/expenses/:expense_id/splits", async (req, res) => {
    try {
        const expenseId = Number(req.params.expense_id);

        if (!Number.isInteger(expenseId) || expenseId <= 0) {
            return res.status(400).json({
                error: "Invalid expense ID."
            });
        }

        const expense = await split.query(
            "SELECT expense_id FROM expenses WHERE expense_id = $1",
            [expenseId]
        );

        if (expense.rows.length === 0) {
            return res.status(404).json({
                error: "Expense not found."
            });
        }

        const splits = await getExpenseSplits(expenseId);

        return res.status(200).json(splits);

    } catch (err) {
        console.error("Get expense splits error:", err.message);

        return res.status(500).json({
            error: "Unable to retrieve expense splits."
        });
    }
});

// ==========================================
// PAYMENT TRACKING API ROUTES
// ==========================================


// Record a member payment

app.post("/api/expenses/:expense_id/payments", async (req, res) => {
    try {
        const expenseId = Number(req.params.expense_id);
        const userId = Number(req.body.user_id);
        const amount = Number(req.body.amount);

        if (!Number.isInteger(expenseId) || expenseId <= 0 ||
            !Number.isInteger(userId) || userId <= 0 ||
            !Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                error: "Please provide valid payment information."
            });
        }

        await split.query("BEGIN");

        try {
            const payment = await recordPayment(
                expenseId,
                userId,
                amount
            );

            // Notify all members involved in this expense
            await notifyExpenseMembers(
                expenseId,
                "payment",
                "A payment has been recorded for a shared expense."
            );

            await split.query("COMMIT");

            return res.status(200).json({
                message: "Payment recorded successfully.",
                payment
            });

        } catch (err) {
            await split.query("ROLLBACK");
            throw err;
        }

    } catch (err) {
        console.error("Record payment error:", err.message);

        if (err.message.includes("payment") ||
            err.message.includes("split")) {
            return res.status(400).json({ error: err.message });
        }

        return res.status(500).json({
            error: "Unable to record payment."
        });
    }
});


// Retrieve payment summary
app.get("/api/expenses/:expense_id/payments", async (req, res) => {
    try {
        const expenseId = Number(req.params.expense_id);

        if (!Number.isInteger(expenseId) || expenseId <= 0) {
            return res.status(400).json({
                error: "Invalid expense ID."
            });
        }

        const payment = await getPaymentDetails(expenseId);

        if (!payment) {
            return res.status(404).json({
                error: "Payment record not found."
            });
        }

        return res.status(200).json(payment);

    } catch (err) {
        console.error("Get payment error:", err.message);

        return res.status(500).json({
            error: "Unable to retrieve payment information."
        });
    }
});


// Update payment due date
app.put("/api/expenses/:expense_id/payments/due-date", async (req, res) => {
    try {
        const expenseId = Number(req.params.expense_id);
        const { due_date } = req.body;

        if (!Number.isInteger(expenseId) || expenseId <= 0 ||
            !due_date || Number.isNaN(Date.parse(due_date)) ||
            !/^\d{4}-\d{2}-\d{2}$/.test(due_date) ||
            new Date(due_date).toISOString().slice(0, 10) !== due_date) {
            return res.status(400).json({
                error: "Please provide a valid due date."
            });
        }

        const payment = await updatePaymentDueDate(
            expenseId,
            due_date
        );

        if (!payment) {
            return res.status(404).json({
                error: "Payment record not found."
            });
        }

        return res.status(200).json({
            message: "Payment due date updated successfully.",
            payment
        });

    } catch (err) {
        console.error("Update due date error:", err.message);

        return res.status(500).json({
            error: "Unable to update payment due date."
        });
    }
});

// ==========================================
// NOTIFICATION API ROUTES
// ==========================================


// Get notifications for a user
app.get("/api/notifications/:user_id", async (req, res) => {
    try {
        const userId = Number(req.params.user_id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                error: "Invalid user ID."
            });
        }

        const notifications = await getNotifications(userId);

        return res.status(200).json(notifications);

    } catch (err) {
        console.error("Get notifications error:", err.message);

        return res.status(500).json({
            error: "Unable to retrieve notifications."
        });
    }
});


// Mark a notification as read
app.put("/api/notifications/:notification_id/read", async (req, res) => {
    try {
        const notificationId = Number(req.params.notification_id);
        const userId = Number(req.body.user_id);

        if (!Number.isInteger(notificationId) || notificationId <= 0 ||
            !Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                error: "Invalid notification or user ID."
            });
        }

        const notification = await markNotificationRead(
            notificationId,
            userId
        );

        if (!notification) {
            return res.status(404).json({
                error: "Notification not found."
            });
        }

        return res.status(200).json({
            message: "Notification marked as read.",
            notification
        });

    } catch (err) {
        console.error("Mark notification error:", err.message);

        return res.status(500).json({
            error: "Unable to update notification."
        });
    }
});

// ==========================================
// DEBT SETTLEMENT API ROUTE
// ==========================================

app.post("/api/expenses/:expense_id/settle", async (req, res) => {
    try {
        const expenseId = Number(req.params.expense_id);
        const userId = Number(req.body.user_id);

        if (!Number.isInteger(expenseId) || expenseId <= 0 ||
            !Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                error: "Invalid expense or user ID."
            });
        }

        await split.query("BEGIN");

        try {
            const settlement = await settleExpenseDebt(
                expenseId,
                userId
            );

            await notifyExpenseMembers(
                expenseId,
                "payment",
                `A member has settled their share of an expense.`
            );

            await split.query("COMMIT");

            return res.status(200).json({
                message: "Debt settled successfully.",
                settlement
            });

        } catch (err) {
            await split.query("ROLLBACK");
            throw err;
        }

    } catch (err) {
        console.error("Debt settlement error:", err.message);

        if (err.message.includes("debt") ||
            err.message.includes("Payment record")) {
            return res.status(404).json({ error: err.message });
        }

        return res.status(500).json({
            error: "Unable to settle debt."
        });
    }
});

// ==========================================
// OVERDUE PAYMENT API ROUTES
// ==========================================

// Refresh overdue payment statuses
app.post("/api/payments/refresh-overdue", async (req, res) => {
    try {
        const updated = await updateOverduePayments();

        return res.status(200).json({
            message: "Overdue payment statuses updated.",
            updated_count: updated.length,
            expenses: updated
        });

    } catch (err) {
        console.error("Refresh overdue error:", err.message);

        return res.status(500).json({
            error: "Unable to update overdue payments."
        });
    }
});


// Retrieve overdue payments for a user
app.get("/api/payments/overdue/:user_id", async (req, res) => {
    try {
        const userId = Number(req.params.user_id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                error: "Invalid user ID."
            });
        }

        await updateOverduePayments();

        const payments = await getOverduePayments(userId);

        return res.status(200).json(payments);

    } catch (err) {
        console.error("Get overdue payments error:", err.message);

        return res.status(500).json({
            error: "Unable to retrieve overdue payments."
        });
    }
});

// ==========================================
// FINANCIAL REPORT API ROUTES
// ==========================================


// Retrieve a user's payment history
app.get("/api/payments/history/:user_id", async (req, res) => {
    try {
        const userId = Number(req.params.user_id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                error: "Invalid user ID."
            });
        }

        const history = await getPaymentHistory(userId);

        return res.status(200).json(history);

    } catch (err) {
        console.error("Payment history error:", err.message);

        return res.status(500).json({
            error: "Unable to retrieve payment history."
        });
    }
});


// Retrieve financial summary
app.get("/api/reports/:user_id", async (req, res) => {
    try {
        const userId = Number(req.params.user_id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                error: "Invalid user ID."
            });
        }

        const report = await getFinancialSummary(userId);

        return res.status(200).json(report);

    } catch (err) {
        console.error("Financial report error:", err.message);

        return res.status(500).json({
            error: "Unable to generate financial report."
        });
    }
});


startServer();



