<?php
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/db.php';

$action = $_GET['action'] ?? '';
$input  = json_decode(file_get_contents('php://input'), true) ?? [];

const VALID_CONDITIONS = ['Good', 'Fair', 'Needs Repair', 'Unavailable'];

function fetchAppState(mysqli $conn, array $user): array {
    $eqRes = $conn->query("
        SELECT equipment_id, equipment_name, category, description, quantity, available_quantity, condition_status, created_at
        FROM equipment
        ORDER BY equipment_id DESC
    ");
    $equipment = [];
    while ($row = $eqRes->fetch_assoc()) {
        $equipment[] = [
            'equipment_id'       => (int)$row['equipment_id'],
            'equipment_name'     => $row['equipment_name'],
            'category'           => $row['category'],
            'description'        => $row['description'] ?? '',
            'quantity'           => (int)$row['quantity'],
            'available_quantity' => (int)$row['available_quantity'],
            'condition_status'   => $row['condition_status'],
            'created_at'         => $row['created_at']
        ];
    }

    $isFaculty = ($user['role'] === 'faculty');
    if ($isFaculty) {
        $brRes = $conn->query("
            SELECT b.borrowing_id, b.user_id, b.equipment_id, b.quantity,
                   b.borrow_date, b.due_date, b.return_date, b.status, b.purpose,
                   u.full_name, u.school_id, u.email, u.year_level, u.course, u.role,
                   e.equipment_name, e.category
            FROM borrowings b
            JOIN users u ON b.user_id = u.user_id
            JOIN equipment e ON b.equipment_id = e.equipment_id
            ORDER BY b.borrow_date DESC
        ");
    } else {
        $stmt = $conn->prepare("
            SELECT b.borrowing_id, b.user_id, b.equipment_id, b.quantity,
                   b.borrow_date, b.due_date, b.return_date, b.status, b.purpose,
                   u.full_name, u.school_id, u.email, u.year_level, u.course, u.role,
                   e.equipment_name, e.category
            FROM borrowings b
            JOIN users u ON b.user_id = u.user_id
            JOIN equipment e ON b.equipment_id = e.equipment_id
            WHERE b.user_id = ?
            ORDER BY b.borrow_date DESC
        ");
        $stmt->bind_param('i', $user['user_id']);
        $stmt->execute();
        $brRes = $stmt->get_result();
    }

    $borrows = [];
    while ($row = $brRes->fetch_assoc()) {
        $borrows[] = [
            'borrowing_id'   => (int)$row['borrowing_id'],
            'user_id'        => (int)$row['user_id'],
            'equipment_id'   => (int)$row['equipment_id'],
            'quantity'       => (int)$row['quantity'],
            'borrow_date'    => $row['borrow_date'],
            'due_date'       => $row['due_date'],
            'return_date'    => $row['return_date'],
            'status'         => $row['status'],
            'purpose'        => $row['purpose'] ?? '',
            'full_name'      => $row['full_name'],
            'school_id'      => $row['school_id'],
            'email'          => $row['email'],
            'year_level'     => $row['year_level'],
            'course'         => $row['course'],
            'role'           => $row['role'],
            'equipment_name' => $row['equipment_name'],
            'category'       => $row['category']
        ];
    }

    $users = [];
    if ($isFaculty) {
        $uRes = $conn->query("
            SELECT user_id, school_id, email, full_name, year_level, course, role, created_at
            FROM users
            ORDER BY created_at DESC
        ");
        while ($uRow = $uRes->fetch_assoc()) {
            $users[] = [
                'user_id'    => (int)$uRow['user_id'],
                'school_id'  => $uRow['school_id'],
                'email'      => $uRow['email'],
                'full_name'  => $uRow['full_name'],
                'year_level' => $uRow['year_level'],
                'course'     => $uRow['course'],
                'role'       => $uRow['role'],
                'created_at' => $uRow['created_at']
            ];
        }
    }

    return [
        'ok'        => true,
        'user'      => $user,
        'equipment' => $equipment,
        'borrows'   => $borrows,
        'users'     => $users
    ];
}

// --- LOGIN (School ID + Full Name + Password) ---
if ($action === 'login') {
    $schoolId = trim($input['school_id'] ?? '');
    $fullName = trim($input['full_name'] ?? '');
    $password = $input['password'] ?? '';

    if ($schoolId === '' || $fullName === '' || $password === '') {
        echo json_encode(['ok' => false, 'error' => 'School ID, Full Name, and Password are required.']);
        exit;
    }

    $stmt = $conn->prepare("
        SELECT user_id, school_id, email, full_name, year_level, course, password_hash, role
        FROM users
        WHERE school_id = ? AND LOWER(full_name) = LOWER(?)
        LIMIT 1
    ");
    $stmt->bind_param('ss', $schoolId, $fullName);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();

    if (!$user || (!password_verify($password, $user['password_hash']) && $password !== $user['password_hash'])) {
        echo json_encode(['ok' => false, 'error' => 'Invalid School ID, Full Name, or Password.']);
        exit;
    }

    $_SESSION['user'] = [
        'user_id'    => (int)$user['user_id'],
        'school_id'  => $user['school_id'],
        'email'      => $user['email'],
        'full_name'  => $user['full_name'],
        'year_level' => $user['year_level'],
        'course'     => $user['course'],
        'role'       => $user['role']
    ];
    echo json_encode(fetchAppState($conn, $_SESSION['user']));
    exit;
}

// --- SIGN UP (redirects user to login; does not auto-login) ---
if ($action === 'signup') {
    $schoolId   = trim($input['school_id'] ?? '');
    $email      = trim($input['email'] ?? '');
    $fullName   = trim($input['full_name'] ?? '');
    $yearLevel  = trim($input['year_level'] ?? '3rd Year');
    $course     = trim($input['course'] ?? '');
    $role       = $input['role'] ?? 'student';
    $password   = $input['password'] ?? '';

    if (!in_array($role, ['student', 'faculty'], true)) {
        $role = 'student';
    }
    if ($role === 'faculty') {
        $yearLevel = $yearLevel !== '' ? $yearLevel : 'N/A (Faculty)';
        $course    = $course !== '' ? $course : 'Faculty';
    }
    if ($schoolId === '' || $email === '' || $fullName === '' || $course === '' || strlen($password) < 6) {
        echo json_encode(['ok' => false, 'error' => 'Please complete all required fields (min 6-char password).']);
        exit;
    }

    $check = $conn->prepare("SELECT user_id FROM users WHERE school_id = ? OR email = ? LIMIT 1");
    $check->bind_param('ss', $schoolId, $email);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        echo json_encode(['ok' => false, 'error' => 'That School ID or Email is already registered.']);
        exit;
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $conn->prepare("
        INSERT INTO users (school_id, email, full_name, year_level, course, password_hash, role)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->bind_param('sssssss', $schoolId, $email, $fullName, $yearLevel, $course, $hash, $role);
    if (!$stmt->execute()) {
        echo json_encode(['ok' => false, 'error' => 'Failed to create account: ' . $conn->error]);
        exit;
    }

    echo json_encode([
        'ok'      => true,
        'message' => 'Account created! Please log in.'
    ]);
    exit;
}

// --- LOGOUT ---
if ($action === 'logout') {
    session_destroy();
    echo json_encode(['ok' => true]);
    exit;
}

if (!isset($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => 'Not authenticated.']);
    exit;
}
$currentUser = $_SESSION['user'];
$isFaculty = ($currentUser['role'] === 'faculty');

// --- GET DATA ---
if ($action === 'data') {
    echo json_encode(fetchAppState($conn, $currentUser));
    exit;
}

// --- BORROW EQUIPMENT ---
if ($action === 'borrow') {
    $equipmentId = (int)($input['equipment_id'] ?? 0);
    $qty         = max(1, (int)($input['quantity'] ?? 1));
    $dueRaw      = trim($input['due_date'] ?? '');
    $purpose     = trim($input['purpose'] ?? 'Academic Use');

    if ($equipmentId <= 0 || $dueRaw === '') {
        echo json_encode(['ok' => false, 'error' => 'Equipment and return date/time are required.']);
        exit;
    }

    $dueMysql = str_replace('T', ' ', $dueRaw);
    if (strlen($dueMysql) === 16) {
        $dueMysql .= ':00';
    }

    $conn->begin_transaction();
    try {
        $eqStmt = $conn->prepare("SELECT available_quantity, condition_status FROM equipment WHERE equipment_id = ? FOR UPDATE");
        $eqStmt->bind_param('i', $equipmentId);
        $eqStmt->execute();
        $eq = $eqStmt->get_result()->fetch_assoc();

        if (!$eq) {
            throw new Exception('Equipment not found.');
        }
        if (in_array($eq['condition_status'], ['Needs Repair', 'Unavailable'], true)) {
            throw new Exception('This equipment is currently ' . $eq['condition_status'] . ' and cannot be borrowed.');
        }
        if ((int)$eq['available_quantity'] < $qty) {
            throw new Exception('Not enough available quantity.');
        }

        $upd = $conn->prepare("UPDATE equipment SET available_quantity = available_quantity - ? WHERE equipment_id = ?");
        $upd->bind_param('ii', $qty, $equipmentId);
        $upd->execute();

        $ins = $conn->prepare("
            INSERT INTO borrowings (user_id, equipment_id, quantity, borrow_date, due_date, status, purpose)
            VALUES (?, ?, ?, NOW(), ?, 'Borrowed', ?)
        ");
        $ins->bind_param('iiiss', $currentUser['user_id'], $equipmentId, $qty, $dueMysql, $purpose);
        $ins->execute();

        $conn->commit();
        echo json_encode(fetchAppState($conn, $currentUser));
    } catch (Exception $ex) {
        $conn->rollback();
        echo json_encode(['ok' => false, 'error' => $ex->getMessage()]);
    }
    exit;
}

// --- ADD EQUIPMENT (Faculty/Admin only) ---
if ($action === 'add_equipment') {
    if (!$isFaculty) {
        echo json_encode(['ok' => false, 'error' => 'Unauthorized action.']);
        exit;
    }
    $name   = trim($input['equipment_name'] ?? '');
    $cat    = trim($input['category'] ?? 'General');
    $desc   = trim($input['description'] ?? '');
    $qty    = max(1, (int)($input['quantity'] ?? 1));
    $status = $input['condition_status'] ?? 'Good';

    if (!in_array($status, VALID_CONDITIONS, true)) {
        $status = 'Good';
    }
    if ($name === '') {
        echo json_encode(['ok' => false, 'error' => 'Equipment name is required.']);
        exit;
    }

    $stmt = $conn->prepare("
        INSERT INTO equipment (equipment_name, category, description, quantity, available_quantity, condition_status)
        VALUES (?, ?, ?, ?, ?, ?)
    ");
    $stmt->bind_param('sssiis', $name, $cat, $desc, $qty, $qty, $status);
    if (!$stmt->execute()) {
        echo json_encode(['ok' => false, 'error' => 'Failed to add equipment: ' . $conn->error]);
        exit;
    }

    echo json_encode(fetchAppState($conn, $currentUser));
    exit;
}

// --- UPDATE EQUIPMENT CONDITION STATUS (Faculty/Admin only) ---
if ($action === 'update_status') {
    if (!$isFaculty) {
        echo json_encode(['ok' => false, 'error' => 'Unauthorized action.']);
        exit;
    }
    $equipmentId = (int)($input['equipment_id'] ?? 0);
    $status      = $input['condition_status'] ?? 'Good';

    if (!in_array($status, VALID_CONDITIONS, true)) {
        echo json_encode(['ok' => false, 'error' => 'Invalid condition status.']);
        exit;
    }

    $stmt = $conn->prepare("UPDATE equipment SET condition_status = ? WHERE equipment_id = ?");
    $stmt->bind_param('si', $status, $equipmentId);
    $stmt->execute();

    echo json_encode(fetchAppState($conn, $currentUser));
    exit;
}

// --- MARK BORROWING RETURNED (Faculty/Admin only) ---
if ($action === 'return_item') {
    if (!$isFaculty) {
        echo json_encode(['ok' => false, 'error' => 'Unauthorized action.']);
        exit;
    }
    $borrowingId = (int)($input['borrowing_id'] ?? 0);

    $conn->begin_transaction();
    try {
        $bStmt = $conn->prepare("SELECT equipment_id, quantity, status FROM borrowings WHERE borrowing_id = ? FOR UPDATE");
        $bStmt->bind_param('i', $borrowingId);
        $bStmt->execute();
        $b = $bStmt->get_result()->fetch_assoc();

        if (!$b || $b['status'] === 'Returned') {
            throw new Exception('Record already returned or not found.');
        }

        $uBr = $conn->prepare("UPDATE borrowings SET status = 'Returned', return_date = NOW() WHERE borrowing_id = ?");
        $uBr->bind_param('i', $borrowingId);
        $uBr->execute();

        $uEq = $conn->prepare("
            UPDATE equipment
            SET available_quantity = LEAST(quantity, available_quantity + ?)
            WHERE equipment_id = ?
        ");
        $qty  = (int)$b['quantity'];
        $eqId = (int)$b['equipment_id'];
        $uEq->bind_param('ii', $qty, $eqId);
        $uEq->execute();

        $conn->commit();
        echo json_encode(fetchAppState($conn, $currentUser));
    } catch (Exception $ex) {
        $conn->rollback();
        echo json_encode(['ok' => false, 'error' => $ex->getMessage()]);
    }
    exit;
}

echo json_encode(['ok' => false, 'error' => 'Unknown action.']);