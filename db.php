<?php
$db_host = 'localhost';
$db_user = 'root';
$db_pass = '';
$db_name = 'equipment_borrowing';

mysqli_report(MYSQLI_REPORT_OFF);
$conn = new mysqli($db_host, $db_user, $db_pass, $db_name);

if ($conn->connect_error) {
    header('Content-Type: application/json');
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Database connection failed: ' . $conn->connect_error]);
    exit;
}

$conn->set_charset('utf8mb4');

/* Automatically mark past-due 'Borrowed' records as 'Overdue' using exact DATETIME */
$conn->query("UPDATE borrowings SET status = 'Overdue' WHERE status = 'Borrowed' AND due_date < NOW()");