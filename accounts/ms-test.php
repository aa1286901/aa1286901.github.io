<?php
declare(strict_types=1);
define('WL',true);
function query($sql,$params=[]){global $calls;$calls[]=[$sql,$params];return new class{function fetchColumn(){return false;}};}
function verify($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
require __DIR__.'/app/ms-import.php';
$a=json_decode(file_get_contents('/tmp/owner.json'));$calls=[];
$id='11111111-2222-3333-4444-555555555555';$folder='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
verify(msId(['meta'=>['href'=>'https://api.moysklad.ru/api/remap/1.2/entity/product/'.$id]])===$id,'Report ID');
verify(msAdd($a,'productfolder',['name'=>'Фенг Бао'],$folder)===-1,'Folder');
$i=msAdd($a,'product',['name'=>'Тестовый товар','code'=>'MS-TEST','pathName'=>'Фенг Бао','productFolder'=>['meta'=>['href'=>'https://api.moysklad.ru/api/remap/1.2/entity/productfolder/'.$folder]],'salePrices'=>[['priceType'=>['name'=>'опт'],'value'=>120000],['priceType'=>['name'=>'Цена продажи розница'],'value'=>150000]],'images'=>['meta'=>['size'=>2]]],$id);
$p=$a->products[$i];verify($p->price==='1200 ₽'&&$p->retailPrice===1500.0&&count($p->images)===2&&$p->cat==='ms-'.$folder,'Product price, photo and category mapping');
verify($a->stock->site->on[$i]===0&&$a->data->rates[$i]===0,'Product arrays');
$j=msAdd($a,'counterparty',['name'=>'Новый магазин','phone'=>'123','actualAddress'=>'Адрес'],$id);verify($a->data->owners[$j]===0&&$a->data->crm->$j->contact->phone==='123','Unassigned store');
$k=msAdd($a,'employee',['name'=>'Новый торговый'],$id);verify($k>0&&$a->data->reps[$k]->name==='Новый торговый'&&$a->fin->staff[count($a->fin->staff)-1]->id===100+$k,'Representative');
verify(str_contains($calls[count($calls)-1][0],'INSERT IGNORE INTO wla_users')&&!str_contains($calls[count($calls)-1][0],'pin'),'Disabled login');
echo "MoySklad mapping OK\n";
