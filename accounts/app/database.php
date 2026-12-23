<?php
declare(strict_types=1);
if(!defined('WL')){http_response_code(404);exit;}
function db(): PDO {
    global $config;
    static $db;
    if(isset($db)) return $db;
    $db=new PDO('mysql:host='.$config['host'].';dbname='.$config['database'].';charset=utf8mb4',$config['user'],$config['password'],[
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false
    ]);
    return $db;
}
function query(string $sql,array $params=[]): PDOStatement {
    $q=db()->prepare($sql);$q->execute($params);return $q;
}
$file=dirname(rtrim($_SERVER['DOCUMENT_ROOT'],'/')).'/workline-private.php';
$config=is_readable($file)?require $file:[];
$ready=!empty($config['hash'])&&!empty($config['database'])&&!empty($config['user']);
if(!$ready)reject('Нет настроек базы данных.',503);
db()->exec("CREATE TABLE IF NOT EXISTS wla_users (
 rep INT PRIMARY KEY, label VARCHAR(80) NOT NULL, pin CHAR(64) UNIQUE, verifier VARCHAR(255),
 enabled TINYINT NOT NULL DEFAULT 0, rev INT NOT NULL DEFAULT 1) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
db()->exec("CREATE TABLE IF NOT EXISTS wla_workspace (id INT PRIMARY KEY, version BIGINT NOT NULL DEFAULT 0, body LONGTEXT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
query("INSERT IGNORE INTO wla_users(rep,label) VALUES(0,'Владелец')");
db()->exec("CREATE TABLE IF NOT EXISTS wla_upgrade_snapshot (release_id VARCHAR(64) PRIMARY KEY, version BIGINT NOT NULL, body LONGTEXT NOT NULL, saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
query("INSERT IGNORE INTO wla_workspace(id) VALUES(1)");
db()->exec("CREATE TABLE IF NOT EXISTS wla_sessions (
 rep INT PRIMARY KEY, digest BINARY(32) NOT NULL UNIQUE, rev INT NOT NULL,
 expires BIGINT NOT NULL) ENGINE=InnoDB");
