<?php
declare(strict_types=1);
define('WL',true);
require __DIR__.'/app/bootstrap.php';
if(isset($_GET['api']))reject('Обновите приложение.',401);
if(isset($_GET['photo'])){
 if(!$logged)reject('Войдите заново.',401);
 serveWL($_GET['photo'],$rep);
}
require __DIR__.'/app/login.php';
require __DIR__.($logged?'/views/team.php':'/views/login.php');
