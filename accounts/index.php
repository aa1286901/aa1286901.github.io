<?php
declare(strict_types=1);
define('WL',true);
require __DIR__.'/app/bootstrap.php';
if(isset($_GET['api']))reject('Обновите приложение.',401);
if(isset($_GET['msphoto'])){
 if(!$logged)reject('Войдите заново.',401);
 require __DIR__.'/app/ms-import.php';
 if(!is_string($_GET['msphoto']))reject('Нет фотографии.',404);
 msServePhoto($_GET['msphoto'],$_GET['p']??'');
}
if(isset($_GET['photo'])){
 if(!$logged)reject('Войдите заново.',401);
 serveWL($_GET['photo'],$rep);
}
require __DIR__.'/app/login.php';
require __DIR__.($logged?'/views/team.php':'/views/login.php');
