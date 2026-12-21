<?php
declare(strict_types=1);
if(!defined('WL')){http_response_code(404);exit;}
?><!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="release" content="__BUILD__"><meta name="csrf" content="<?=$csrf?>">
<link rel="manifest" href="team.webmanifest"><link rel="icon" href="favicon.png"><link rel="apple-touch-icon" href="assets/icons/team-wl-180.png">
<title>WorkLine · Вход</title><link rel="stylesheet" href="assets/css/login.css?v=__BUILD__"></head>
<body><main>

<section class="login"><picture><source media="(prefers-color-scheme:dark)" srcset="assets/brand/brand-dark.svg"><img src="assets/brand/brand-light.svg" alt="WorkLine"></picture>

<h1><?=$setup?'Первый вход владельца':'Вход в WorkLine'?></h1>
<p><?=$setup?'Введите пароль прежнего кабинета и задайте личный код из 9 цифр.':'Введите личный код из 9 цифр'?></p>
<form method="post"><input type="hidden" name="csrf" value="<?=$csrf?>">
<?php if($setup):?><input type="password" name="password" autocomplete="current-password" placeholder="Пароль владельца" required><?php endif?>
<label style="display:block;position:relative">
<input id="pin" type="password" inputmode="numeric" name="code" aria-label="Личный код" autocomplete="<?=$setup?'new-password':'current-password'?>" placeholder="000 000 000" maxlength="11" pattern="[0-9]{3} ?[0-9]{3} ?[0-9]{3}" required style="text-align:center;letter-spacing:4px;font-size:23px;color:transparent;caret-color:var(--red)">
<span id="dots" aria-hidden="true" style="position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;letter-spacing:4px;font-size:23px;white-space:pre"></span></label>
<?php if($setup):?><input type="password" inputmode="numeric" name="repeat" autocomplete="new-password" placeholder="Повторите 9 цифр" maxlength="11" required><?php endif?>
<p role="alert"><?=$error?></p><button><?=$setup?'Активировать владельца':'Войти'?></button></form>
<script src="assets/js/login.js?v=__BUILD__"></script></section></main></body></html>
