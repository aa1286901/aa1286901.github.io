<?php
define('WL',true);
require 'public/core.php';
$config=['host'=>'127.0.0.1;port=33079','database'=>'wl_ci','user'=>'wl_ci','password'=>'ephemeral_ci'];
schema();
$set=['rows'=>[['id'=>'a','name'=>'Пример'],['id'=>'b','name'=>'Проверка']],'meta'=>['size'=>3]];
storePage('product',0,$set);
$set['rows'][0]['name']='Обновлено';
storePage('product',0,$set);
storePage('product',2,['rows'=>[['id'=>'c','name'=>'Товар']],'meta'=>['size'=>3]]);
if(query('SELECT COUNT(*) FROM wl_source')->fetchColumn()!=3||query("SELECT label FROM wl_source WHERE uid='a'")->fetchColumn()!=='Обновлено'||query('SELECT cursor_n FROM wl_progress')->fetchColumn()!=3)throw new Exception('Pagination or upsert failed');
echo "MariaDB import, resume and update OK\n";
