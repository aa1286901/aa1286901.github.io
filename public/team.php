<?php if(!defined('WL')||!$logged){http_response_code(404);exit;} ?><!doctype html><html lang="ru"><meta charset="utf-8"><meta name="csrf" content="<?=$csrf?>">
<link rel="manifest" href="./team.webmanifest?v=brand-1220">
<link rel="apple-touch-icon" sizes="180x180" href="./team-wl-180.png?v=brand-1220">
<link rel="icon" type="image/png" sizes="32x32" href="./team-wl-32.png?v=brand-1220">
<meta name="theme-color" content="#f7f7f9"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Команда · WorkLine</title>
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:root{font:16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums;--bg:#fff;--fg:#1a1b1e;--sub:#606369;--line:#e4e5e7;--card:#fff;--surface:#f5f6f7;--red:#cb1010;--action:#cb1010;--ok:#156448;--soft:#fff0f2;--edge:20px;--rail:248px}
.dark{color-scheme:dark;--bg:#151517;--fg:#fafafa;--sub:#b5b7bc;--line:#353539;--card:#1c1c1f;--surface:#242428;--red:#ff453b;--action:#ce1010;--ok:#87d9b2;--soft:#392329}
body{margin:0 auto;background:var(--bg);color:var(--fg);max-width:760px;padding:env(safe-area-inset-top) var(--edge) calc(96px + env(safe-area-inset-bottom))}
svg,.row svg,.tool-button svg,nav button.active svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;flex:none}
button,input,select,a{font:inherit;color:inherit;background:transparent;border:none;text-decoration:none}
button,a,summary{cursor:pointer;padding:0;touch-action:manipulation}
button:active,a:active{opacity:.72}button:disabled{opacity:.45;cursor:default}
header,.flex,.row,.tabs,.btn,.square,nav,.counter,.role-button,.profile-identity,.panel-head,.store-tools,.search-bar,.tool-button,.wl-back{display:flex;align-items:center;gap:12px}
.grow{flex:1;min-width:0}
header{height:60px;border-bottom:1px solid var(--line);margin-bottom:24px;gap:8px}
strong,h1,h2,.btn,.amount,.tiles b,.counter{font-weight:600}
b,summary,.tool-button,nav button,.tabs button{font-weight:500}
header strong{font-size:21px;letter-spacing:-1px}
em,.accent,.active{color:var(--red);font-style:normal}
.role-button,.wl-back,.tool-button{min-height:44px;font-size:14px;gap:8px}
.role-button{min-width:0;color:var(--sub);font-size:13px;gap:4px}
small,p,label{display:block;color:var(--sub);font-size:14px;margin:4px 0}
h1,h2,.amount{line-height:1.16;overflow-wrap:anywhere}
h1{font-size:clamp(28px,7vw,36px);letter-spacing:-.03em;margin:12px 0 16px}
h2{font-size:19px;margin:24px 0 8px}
.page-title{margin:0 0 20px}.page-title h1{margin:0}
.square,.badge,.choice,.profile-avatar,.stop{display:inline-grid;place-items:center;flex:none;border-radius:8px}
.square{width:44px;height:44px;background:var(--surface)}
.badge{color:var(--sub);background:var(--surface);font-size:12px;padding:4px 8px;border-radius:6px}
header .badge{background:none;padding:0}
.row,.box,.tabs,.btn{width:100%;margin:12px 0;text-align:left;overflow-wrap:anywhere}
.box,.hero,.focus-card{padding:16px;background:var(--card);border:1px solid var(--line);border-radius:16px;margin:12px 0}
.row{margin:0;padding:12px 0;min-height:60px;border-bottom:1px solid var(--line)}
.row .square{width:24px;height:32px;background:none;color:var(--sub)}
.row>svg,.disclosure summary svg{color:var(--sub)}
.row small{margin:4px 0 0}.row.selected,.choice-row[aria-pressed=true]{background:var(--soft)}
.box .row:last-child{border:0}.row strong{font-size:20px}
.done,.done small{color:var(--ok)}
.hero,.focus-card{padding:20px;background:var(--surface);border:0}
.hero h1,.focus-card h2{margin:8px 0;font-size:24px}
.hero .flex{margin-top:16px}.hero .flex>div{flex:1}.hero b{font-size:20px}
.focus-card .btn{margin:16px 0 0}
.amount{font-size:clamp(28px,8vw,40px);letter-spacing:-.03em;margin:8px 0}
.btn{justify-content:center;text-align:center;padding:12px 16px;background:var(--action);color:white;border-radius:10px;min-height:48px;gap:8px}
.btn.alt{background:var(--card);color:var(--fg);border:1px solid var(--line);font-weight:500}
input,select{width:100%;min-width:0;padding:12px;border:1px solid var(--line);font-size:16px;margin:4px 0;border-radius:10px;color:var(--fg);background:var(--surface)}
.tabs{padding:4px;gap:4px;border-radius:12px;background:var(--surface)}
.tabs button{flex:1;min-height:40px;font-size:14px;border-radius:8px;padding:8px 4px;color:var(--sub)}
.tabs .on{background:var(--card);color:var(--fg);box-shadow:0 0 0 1px var(--line)}
.counter{gap:4px;border:1px solid var(--line);border-radius:10px;padding:2px}.counter button{height:36px;width:36px;border-radius:8px;font-size:20px}
nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,760px);padding:4px 4px calc(4px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--line);gap:0;z-index:3}
nav button{flex:1;display:grid;place-items:center;align-content:center;color:var(--sub);font-size:12px;gap:4px;min-height:52px;min-width:0}
nav .active{color:var(--red);font-weight:600}
.log{border-left:2px solid var(--line);padding:4px 0 12px 12px;margin-left:8px}
.sticky,.action-dock{position:sticky;bottom:calc(60px + env(safe-area-inset-bottom));padding:8px 0;background:var(--bg);z-index:2;border-top:1px solid var(--line);margin-top:16px}
.action-dock .btn{margin:4px 0}
progress{display:block;width:100%;height:8px;accent-color:var(--red);margin:16px 0 8px}
.tiles{margin-bottom:16px}
.tiles .box,.control-list .row{display:flex;align-items:center;gap:12px;background:none;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:12px 0;min-height:56px;margin:0}
.tiles b,.control-list .row small{order:1;font-size:18px;color:var(--fg);margin:0 0 0 auto}
.tiles small{font-size:16px;color:inherit}.control-list .grow{display:contents}.control-list .row>svg{order:2}
.tick{width:24px;height:24px;flex:none;accent-color:var(--red)}.picker{min-height:52px;border-bottom:1px solid var(--line)}
.flex .row{min-width:0}.day-switch{touch-action:pan-y}
.disclosure>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:20px}
.disclosure>summary::-webkit-details-marker{display:none}.disclosure>summary svg{width:16px;height:16px;color:var(--sub)}
.disclosure[open]>summary svg{transform:rotate(180deg)}.disclosure-body{padding-top:8px}
:focus-visible{outline:2px solid var(--red);outline-offset:3px}
.wl-sheet-open{overflow:hidden}
dialog{position:fixed;inset:auto 0 0;margin:0 auto;width:min(100%,560px);max-width:100%;max-height:85dvh;padding:0;border:1px solid var(--line);border-bottom:0;border-radius:20px 20px 0 0;background:var(--card);color:var(--fg)}
dialog::backdrop{background:#16121c66}
.panel-inner{padding:8px 20px calc(20px + env(safe-area-inset-bottom))}
.panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px}
.panel-head h2{margin:0}.panel-head button{background:var(--bg)}
.panel-grip{display:grid;place-items:center;height:22px;touch-action:none}
.panel-grip::after{content:'';width:34px;height:4px;background:var(--line);border-radius:4px}
nav button.active span{background:none}
input,select{background:var(--surface)}
.search-bar svg{width:18px;height:18px}
.search-bar input{border:0;background:transparent;padding:10px 0;min-height:44px;margin:0;color:var(--fg)}
.flat-list{margin:0 0 12px}.empty-note{padding:16px 0}
.choice{width:22px;height:22px;border:1px solid var(--sub);border-radius:6px;display:grid;place-items:center;flex:none}
.choice svg{width:16px;height:16px}.choice-row[aria-pressed=true] .choice{background:var(--action);color:white;border-color:var(--action)}
.store-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.store-metrics b{display:block;font-size:clamp(16px,5vw,25px)}
.search-bar{padding:0 12px;color:var(--sub);background:var(--surface);border-radius:10px;margin-bottom:8px}
.store-tools{justify-content:space-between;border-bottom:1px solid var(--line);gap:8px}
.profile-identity{padding:8px 0 20px;border-bottom:1px solid var(--line)}.profile-identity b{font-size:20px}
.profile-avatar{width:48px;height:48px;background:var(--surface);border-radius:12px}
.stop{height:28px;min-width:28px;margin-right:8px;background:var(--surface);font-size:14px}
.stop.next{color:white;background:var(--action)}
.target{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.target b{color:var(--red)}
.comparison{margin:16px 0;display:grid;gap:8px}
.comparison span{background:var(--line);border-radius:4px;overflow:hidden}
.comparison i{display:block;height:8px;background:var(--sub)}
.comparison span:first-child i{background:var(--red)}
.sales-report .btn{width:auto;padding:0;min-height:44px;background:transparent;border:0;color:var(--red);margin:8px 0 0}
.sales-report{padding-bottom:12px}
@media (hover:hover){.row:hover,.tiles button:hover,nav button:hover,.btn.alt:hover,.disclosure:hover{background:var(--surface)}.btn:not(.alt):hover{opacity:.9}.tool-button:hover,.role-button:hover{color:var(--red)}}
@media(prefers-reduced-motion:no-preference){
button,a,summary{transition:background-color .14s ease-out,color .14s ease-out,opacity .14s ease-out}
.screen.entering,dialog[open]{animation:arrive .18s ease-out}
@keyframes arrive{from{opacity:.5;transform:translateY(4px)}to{opacity:1;transform:none}}}
@media(max-width:370px){:root{--edge:12px}.role-button,.tool-button{font-size:12px}header strong{font-size:18px}.focus-card,.hero,.box{padding:12px}.flex{gap:8px}.store-metrics{gap:4px}header{gap:4px}}
@media screen and (min-width:960px){
body{max-width:1680px;padding:40px 48px 80px calc(var(--rail) + 48px)}
header,nav{position:fixed;left:max(0px,50% - 840px);width:var(--rail);background:var(--surface);border:0;border-right:1px solid var(--line)}
header{top:0;height:120px;padding:24px;display:grid;grid-template-columns:1fr auto;gap:0}
.role-button{grid-column:1/-1;justify-content:space-between}
nav{top:120px;transform:none;flex-direction:column;align-items:stretch;padding:0 12px 24px;gap:4px;overflow:auto}
nav button{flex:none;display:flex;gap:12px;min-height:44px;border-radius:8px;padding:0 12px;font-size:15px}
nav button:last-child{margin-top:auto}nav .active,nav button:hover{background:var(--bg)}
.action-dock,.sticky{bottom:0}
.overview{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:28px;align-items:start;margin:28px 0}
.overview .focus-card,.overview h2{margin-top:0}
.screen>.btn,.action-dock .btn,.focus-card .btn:not(.alt){width:fit-content;min-width:200px}
.store-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:32px}
.screen .row{min-height:64px}.tiles{display:grid;grid-template-columns:1fr 1fr;column-gap:32px}
dialog{inset:0;margin:auto;border-radius:16px;border:1px solid var(--line)}
}
@media print{header,nav,button,.wl-back,.trace,a,details,.tick,.store-tools,.search-bar,.action-dock{display:none!important}body{max-width:none;padding:0;--fg:black;--bg:white;--card:white;--sub:#222}.row{break-inside:avoid;border-radius:0;margin:0;padding:8px}.badge{color:black}input{border:none}}
/* WorkLine mobile surfaces and controls */
:root {
 --bg:#f7f7f9;
 --surface:#eeeef1;
 --fg:#121215;
 --sub:#595960;
 --red:#c70e0e;
 --action:#cd1010;
 --soft:#fdeae7;
 --glass:rgba(252,252,254,.88);
 --shine:rgba(255,255,255,.92);
 --lift:0 2px 8px #18192509,0 1px 2px #18192507;
 --floating:0 5px 24px #15162a1a,inset 0 1px 1px var(--shine);
 --edge:16px;
 --dock:calc(84px + env(safe-area-inset-bottom));
}
.dark {
 --bg:#101012;
 --surface:#2a2a2f;
 --card:#1d1d21;
 --glass:rgba(34,34,38,.9);
 --shine:rgba(255,255,255,.13);
 --lift:0 0 0 1px #ffffff0b;
 --floating:0 6px 24px #0005,inset 0 1px 1px var(--shine);
 --red:#ff483e;
 --soft:#3b201e;
 --fg:#f8f8fb;
 --sub:#bcbcc3;
}
html {background:var(--bg); -webkit-text-size-adjust:100%; scroll-padding-bottom:var(--dock)}
body {padding-bottom:calc(var(--dock) + 32px);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif}
.screen,.flex>*,.row>* {min-width:0}
h1,.page-title h1 {font-size:clamp(29px,8.2vw,36px);font-weight:750;letter-spacing:-.035em;line-height:1.13}
.page-title p {font-size:18px}
h2,summary,.row b,.tool-button,.tabs button {font-weight:600}
h2 {font-size:21px;letter-spacing:-.02em}
strong,.amount,.total-line b,.store-metrics b {font-weight:700}
small:empty {display:none}
button,summary {touch-action:manipulation}
header strong,.brand {font-weight:750;letter-spacing:-.045em}
.welcome {min-height:84vh;min-height:84svh;display:flex;flex-direction:column;justify-content:center;max-width:380px;margin:auto;text-align:center}
.welcome .brand {font-size:52px}
.welcome h1 {font-size:24px;margin:0 0 8px}
.welcome p {font-size:16px}
.welcome .btn {margin-top:32px}
html[data-role="guest"] body {padding:env(safe-area-inset-top) 24px env(safe-area-inset-bottom);max-width:100%}
.box,.hero,.focus-card,.row,.tiles .box,.control-list .row,.total-line,.profile-identity {
 background:var(--card);border-radius:18px;border:0;box-shadow:var(--lift);
 padding:16px;margin:10px 0;overflow-wrap:anywhere
}
.row {padding:14px;gap:10px;min-height:56px}
.row .square,.disclosure summary svg {color:var(--red)}
.row svg,.square svg {width:20px;height:20px;stroke-width:1.8}
.row>svg {width:16px;color:var(--sub)}
.row b {font-size:16px}
.row small {font-size:14px;line-height:1.3}
.row.selected,.choice-row[aria-pressed=true],.row.day-card,.repeat,.bonus {background:var(--soft);color:var(--red)}
.row.day-card .grow {display:flex;justify-content:space-between;align-items:center;gap:8px;color:var(--fg)}
.row.day-card small {margin:0}
.row .right {text-align:right;max-width:44%;flex-shrink:0}
.right small {font-size:12px}
.store-card .right b,.order-card .right b {font-size:17px}
.store-card .grow small {font-size:13px}
.store-card,.order-card {min-height:76px}
.order-card b {font-size:18px}
.status,.bonus,.visit-active {
 display:inline-block;padding:4px 8px;font-size:13px;border-radius:10px;font-weight:600;
}
.status {color:var(--sub);background:var(--surface);max-width:100%}
.right .status {display:table;margin:4px 0 0 auto}
.status.success,.visit-active {background:#27be6d1c;color:var(--ok)}
.status.danger {background:var(--soft);color:var(--red)}
.status.moving {background:#278fff1a;color:#16569e}
.dark .status.moving {color:#8ac8ff}
.visit-active {display:block;padding:12px;font-size:16px}
.visit-active::before {content:'●';margin-right:8px}
.store-tools {border:0;padding:0 4px}
.store-tools small {margin:0}
.search-bar,.tabs,input,select {border-radius:14px;border:0}
.search-bar {margin:8px 0 12px}
.tabs {gap:2px}
.tabs button {border-radius:11px;font-size:clamp(12px,3.35vw,15px);font-weight:600;color:var(--fg);overflow-wrap:normal}
.tabs .on {background:var(--action);color:white;box-shadow:0 2px 5px #77041616}
.square {border-radius:14px}
.choice {border-radius:50%;width:28px;height:28px}
.btn {font-size:17px;border-radius:16px;font-weight:650;min-height:50px}
.btn.alt {background:var(--surface);border:0;font-weight:550}
.btn.exit,.btn.repeat,.btn.alt.wl-back {color:var(--red)}
.btn.exit {margin-top:24px}
.btn.repeat {justify-content:flex-start;font-size:16px}
.focus-card,.hero {padding:20px}
.focus-card h2,.hero h1 {font-weight:700}
.hero .flex>div+div {border-left:1px solid var(--line);padding-left:12px}
.total-line {background:var(--surface);box-shadow:none;padding:12px 16px}
.total-line b {font-size:19px}
.store-metrics {gap:8px}
.store-metrics .box {padding:12px}
.store-metrics b {font-size:clamp(17px,5vw,24px)}
.profile-identity {margin-bottom:20px}
.profile-avatar {border-radius:50%;width:60px;height:60px;background:var(--action);color:white;font-weight:700;font-size:21px}
.profile-identity b {font-size:20px;font-weight:700}
.profile-identity+.row {margin-top:16px}
.counter {border:0;background:var(--surface);border-radius:20px;gap:0;flex-shrink:0}
.counter button {height:40px;width:36px;font-size:24px;color:var(--red)}
.counter button:active {background:var(--soft);border-radius:50%}
.box .row,.disclosure-body .row,dialog .row,.group .row {box-shadow:none;border-radius:0;border-bottom:1px solid var(--line);margin:0;background:transparent}
.box .row {padding-inline:0}
.group {background:var(--card);border-radius:18px;box-shadow:var(--lift);margin:12px 0}
.group .row:last-child,dialog .row:last-child {border-bottom:0}
.log {position:relative;padding:0 4px 20px 20px;margin:0 0 0 10px;border-left:2px solid var(--red);font-size:15px}
.log::before {content:'';position:absolute;left:-7px;top:3px;width:12px;height:12px;background:var(--red);border-radius:50%}
.log:last-child {border-color:transparent;padding-bottom:4px}
.log:last-child::before {box-shadow:inset 0 0 0 2px var(--red);background:var(--card)}
dialog,.action-dock {
 background:var(--glass);-webkit-backdrop-filter:blur(28px) saturate(155%);backdrop-filter:blur(28px) saturate(155%);
 box-shadow:var(--floating);border:1px solid var(--shine)
}
dialog {border-radius:32px 32px 0 0;max-height:88dvh;overscroll-behavior:contain}
dialog::backdrop {background:#11121755}
.panel-inner {padding:4px 16px calc(24px + env(safe-area-inset-bottom))}
.panel-head h2 {font-size:25px;font-weight:700}
.panel-head button {border-radius:50%;background:var(--surface)}
.panel-grip {height:24px}
.panel-grip::after {width:44px;background:var(--sub);opacity:.45}
dialog .flat-list,.panel-inner>.options {border-radius:18px;background:var(--card);margin-top:12px}
dialog .row>svg:last-child {color:var(--red)}
.action-dock {border-radius:22px;padding:12px 16px;margin:12px -4px 0;bottom:var(--dock)}
.action-dock .btn {margin:8px 0 0}
.action-dock .btn:only-child {margin:0}
.action-dock small {color:var(--red)}
.sales-report .btn {background:transparent}
@media screen and (max-width:959px){
 header {border:0;min-height:48px;height:auto;margin:8px 0;gap:8px}
 header strong {font-size:20px}
 header .role-button {font-size:12px;min-height:36px;text-align:right}
 .screen>.page-title,.screen>h1 {margin:8px 0 16px}
 .wl-back {display:inline-flex;color:var(--red);min-height:44px}
 nav {
  width:min(calc(100% - 24px),736px);bottom:calc(8px + env(safe-area-inset-bottom));border:1px solid var(--shine);
  padding:4px;background:var(--glass);border-radius:32px;box-shadow:var(--floating);
  -webkit-backdrop-filter:blur(26px) saturate(160%);backdrop-filter:blur(26px) saturate(160%)
 }
 nav button {min-height:54px;border-radius:28px;gap:3px;font-size:clamp(11px,3vw,13px)}
 nav button svg,nav button.active svg {width:22px;height:22px;stroke-width:1.85}
 nav button.active {background:var(--soft)}
 .screen:has(.action-dock) {padding-bottom:8px}
}
@media(max-width:375px){
 :root {--edge:12px}
 .row,.box,.tiles .box,.control-list .row {padding:12px;gap:6px}
 .store-card .right b,.row b {font-size:15px}
 .counter button {width:32px}
 .store-card>svg {display:none}
 .store-metrics small {font-size:12px}
 .store-tools .tool-button {font-size:13px}
 .flex {gap:8px}
 header .badge {display:none}
}
@media screen and (min-width:960px){
 dialog {border-radius:24px}
 .action-dock {bottom:12px}
 nav .active {border-radius:14px;box-shadow:var(--lift)}
 .store-list {gap:0 20px}
 .tiles {column-gap:20px}
 .screen>.btn.repeat {width:auto}
}
@media print{
 .group,.box,.row,.hero,.focus-card {box-shadow:none}
}

.brand em,header strong em {color:#e01612}
.dark .brand em,.dark header strong em {color:#ff3027}
.brand {font-weight:800;letter-spacing:-.05em}
@supports (-webkit-background-clip:text){
 .dark .brand,.brand em {background:linear-gradient(#fff 20%,#b4b4b7 83%);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
 .brand em,.dark .brand em {background-image:linear-gradient(#ff3b30 18%,#d00908 62%,#a40705 85%)}
}
.stop-title {display:flex;align-items:baseline;gap:10px;font-size:17px}
.stop-title .stop {margin:0;padding:0 9px;white-space:nowrap;font-size:13px;font-weight:600}
.cargo-tag {display:grid;place-items:center;background:#ffda87;color:#402401;border-radius:12px;padding:7px 9px;font-size:11px;font-weight:600;line-height:1.25;flex:none}
.cargo-tag span {font-size:21px;font-weight:750;white-space:nowrap}
.shipment {display:flex;gap:12px;align-items:center;text-align:left}
.box .row.shipment {margin:12px 0 0;padding:12px 0 0;border-top:1px solid var(--line);border-bottom:0}
.shipment .grow b {display:block;font-size:18px}
.shipment small {display:block;margin-top:2px}
.btn.sticky {bottom:var(--dock);background:var(--action);box-shadow:0 4px 16px #0002;border:none}
@media(min-width:960px){.btn.sticky{bottom:12px}}
.shelf {margin:20px 0 0;min-width:0}
.shelf h2 {margin:0;font-size:20px;letter-spacing:-.03em}
.shelf .flex {gap:6px}
.shelf .flex>button {height:36px;width:36px;display:grid;place-items:center;border-radius:50%;background:var(--surface)}
.shelf .flex>button:first-of-type svg {transform:rotate(180deg)}
.rail {display:flex;gap:12px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;padding:10px 3px 12px;scroll-padding-inline:3px;margin:0 -3px;scrollbar-width:none}
.rail::-webkit-scrollbar {display:none}
.sku {flex:0 0 clamp(146px,43%,196px);display:flex;flex-direction:column;scroll-snap-align:start;background:var(--card);border-radius:21px;box-shadow:var(--lift);border:1px solid var(--line);overflow:hidden}
.sku.chosen {border-color:var(--red)}
.sku-info {display:flex;flex-direction:column;flex:1;text-align:left;width:100%;padding-bottom:10px;align-items:stretch}
.photo {display:block;position:relative;background:#141417;overflow:hidden}
.photo img {display:block;width:100%;aspect-ratio:1;object-fit:contain;color:#fff}
.photo i {position:absolute;bottom:6px;left:8px;font-size:11px;background:#111b;color:white;padding:2px 6px;border-radius:8px;font-style:normal}
.sku-info strong {font-size:16px;line-height:1.15;letter-spacing:-.025em;margin:12px 10px 0}
.sku-info small {font-size:13px;margin:4px 10px 10px}
.sku-price {display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin:auto 10px 0;font-weight:700;font-size:17px}
.sku-price .bonus {font-size:12px;padding:2px 5px}
.sku .counter {margin:0 8px 8px;justify-content:space-between;padding:0}
.sku .counter button,.sku-editor .counter button {width:44px;height:44px}
.sku .counter output {font-size:16px}
.sku-editor .photo {border-radius:22px}
.sku-editor img {height:clamp(150px,33dvh,350px)}
.sku-editor .counter {width:156px;padding:0}
.sku-editor input {margin:0;flex:1;border:0;text-align:center;padding:8px 0;background:transparent;font-weight:650}
.sku-editor .flex {margin:16px 0;justify-content:space-between;flex-wrap:wrap}
.sku-editor strong {font-size:22px}
.sku-editor .btn {margin-bottom:0}
.sku-editor p {margin-top:12px;font-size:16px;color:var(--fg)}
.order-summary {display:flex;width:100%;justify-content:space-between;align-items:center;text-align:left;font-weight:650;gap:6px;flex-wrap:wrap}
.order-summary span {color:var(--red);font-size:15px}
.order-summary b {font-weight:700;font-size:18px}
.action-dock.order-foot {padding:10px 14px}
.order-foot .btn {min-height:44px;padding:9px 14px}
@media(min-width:960px){.order-foot.action-dock{display:block}.order-foot.action-dock .btn{width:100%}}
@media(prefers-reduced-motion:no-preference){.rail {scroll-behavior:smooth}.sku-info img{transition:transform .28s}.sku-info:active img{transform:scale(1.05)}}
/* WorkLine theme for Framework7 Core */
html.wl-live,html.wl-live body{overflow:hidden;height:100%;padding:0;max-width:none;overscroll-behavior:none}
.wl-live main{height:100%;display:flex;flex-direction:column;isolation:isolate}
.wl-live .view{position:relative;flex:1;min-height:0;overflow:hidden;isolation:isolate}
.wl-live .page,.wl-live .page-content{position:absolute;inset:0;background:var(--bg)}
.wl-live .page-content{overflow:auto;overscroll-behavior-y:contain;scroll-padding-bottom:calc(var(--dock) + 60px);-webkit-overflow-scrolling:touch}
.wl-live .sheet-body{padding:0 var(--edge) calc(var(--dock) + 24px);max-width:760px;margin:auto}
.wl-live .page-previous{transform:translate3d(-20%,0,0);visibility:hidden;pointer-events:none}
.wl-live .page-current{z-index:2;transform:translate3d(0,0,0)}
.wl-live .page-next{z-index:3;transform:translate3d(100%,0,0)}
.wl-live .router-transition .page,.wl-live .page-swipeback-active,.wl-live .page-transitioning{visibility:visible;will-change:transform}
.wl-live .router-transition,.wl-live:has(.page-transitioning) main{pointer-events:none}
.wl-live .page-transitioning{transition:transform .28s cubic-bezier(.22,.74,.23,1)}
.wl-live .page-swipeback-active.page-current,.wl-live .router-transition .page-next,.wl-live .router-transition-backward .page-current{box-shadow:-10px 0 38px #0002}
@keyframes wl-in{from{transform:translate3d(100%,0,0)}to{transform:translate3d(0,0,0)}}
@keyframes wl-recede{from{transform:translate3d(0,0,0)}to{transform:translate3d(-20%,0,0);filter:brightness(.86)}}
.wl-live .router-transition-forward .page-next{animation:wl-in .34s cubic-bezier(.22,.74,.23,1) both}
.wl-live .router-transition-forward .page-current{animation:wl-recede .34s cubic-bezier(.22,.74,.23,1) both}
.wl-live .router-transition-backward .page-current{animation:wl-in .31s cubic-bezier(.7,0,.8,.4) reverse both}
.wl-live .router-transition-backward .page-previous{animation:wl-recede .31s cubic-bezier(.7,0,.8,.4) reverse both}
.wl-live header{z-index:5}
.wl-live header .wl-caption{display:none}
.wl-live nav{z-index:7}
.wl-live nav button{position:relative;transition:color .22s}
.wl-live nav button.active{background:none;box-shadow:none}
.wl-live nav:before{content:'';position:absolute;pointer-events:none;border-radius:28px;z-index:-1;background:var(--soft);left:4px;top:4px;bottom:4px;width:calc((100% - 8px)/var(--items));transform:translateX(calc(var(--at)*100%));transition:transform .32s cubic-bezier(.2,.82,.22,1.08)}
.wl-live nav{gap:0}
.wl-live nav button.active svg{stroke-width:2}
.wl-live button:active:not(:disabled),.wl-live button.active-state:not(:disabled){scale:.978;opacity:.76}
.wl-live button{transition:scale .16s ease,background-color .18s,color .18s}
.wl-live .counter button:active{scale:.86}
.wl-live .wl-back{font-size:16px;font-weight:500;gap:3px;color:var(--red)}
.wl-live .wl-back svg{width:22px;height:22px}
.wl-live .store-card,.wl-live .order-card,.wl-live .box{border-radius:19px}
.wl-live .row:active{background:var(--surface)}
.wl-live .hero,.wl-live .focus-card{border-radius:24px}
.wl-live .sku .counter output{min-width:24px;text-align:center}
.wl-live .sku.chosen .counter{background:var(--soft)}
.wl-live .sku.chosen output{color:var(--red)}
body.wl-sheet-open main{pointer-events:none}
dialog[open]{animation:none}
dialog[open]::backdrop{background:#0d0f1559;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
.panel-grip{touch-action:none;cursor:grab;height:28px}
.panel-head .square{width:40px;height:40px}
.wl-live .wl-note{position:fixed;top:calc(env(safe-area-inset-top) + 12px);left:50%;width:max-content;max-width:90vw;transform:translateX(-50%);z-index:15;display:flex;gap:10px;align-items:center;font-size:15px;font-weight:600;background:var(--glass);color:var(--fg);border:1px solid var(--shine);padding:14px 20px;border-radius:30px;box-shadow:var(--floating);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);pointer-events:none}
.wl-note svg{color:var(--ok);stroke-width:2.5}
.wl-note:empty{display:none}
.wl-live .page-previous [id]{pointer-events:none}
@media(max-width:959px){
 .wl-live header{position:relative;margin:0 auto;width:100%;max-width:760px;padding:calc(env(safe-area-inset-top) + 6px) var(--edge) 6px;min-height:calc(env(safe-area-inset-top) + 54px);flex:none}
 .wl-live header>*{transition:opacity .18s,translate .22s}
 .wl-live header .wl-caption{display:block;position:absolute;inset:auto 12% 14px;text-align:center;font-size:17px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;opacity:0;translate:0 6px}
 .wl-live header.compact{box-shadow:0 1px 0 var(--line);background:var(--glass)}
 .wl-live header.compact>*{opacity:0;translate:0 -6px}
 .wl-live header.compact .wl-caption{opacity:1;translate:0 0}
 .wl-live .page-content{scrollbar-width:none}
 .wl-live .screen>.page-title,.wl-live .screen>h1{margin-top:5px}
 .wl-live .screen>.page-title p{font-size:16px}
 .wl-live .wl-back{position:sticky;top:0;background:var(--bg);z-index:2;border-radius:0 0 15px 0;padding-right:14px}
 .wl-live .shelf .flex>button{display:none}
 .wl-live .rail{margin-right:calc(0px - var(--edge));padding-right:var(--edge)}
 .wl-live .tabs{border-radius:15px}
 .wl-live .tabs .on{background:var(--card);color:var(--red);box-shadow:var(--lift)}
}
@media(min-width:960px){
 .wl-live .view{margin-left:var(--rail)}
 .wl-live .sheet-body{max-width:1230px;padding:32px 36px 80px}
 .wl-live header,.wl-live nav{left:0}
 .wl-live nav{gap:6px}
 .wl-live nav:before{display:none}
 .wl-live nav button.active{background:var(--soft)}
}
@media(prefers-reduced-motion:reduce){
 .wl-live *{transition-duration:.001s!important;animation-duration:.001s!important}
}
@media print{
 html.wl-live,html.wl-live body,.wl-live main,.wl-live .view,.wl-live .page-current,.wl-live .page-content{position:static;transform:none;display:block;overflow:visible;height:auto;margin:0}
 .wl-live .page:not(.page-current){display:none}
}

.review-track{display:flex;align-items:stretch;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x mandatory;border-radius:17px;margin:9px 0;background:var(--card);overscroll-behavior-x:contain}
.review-track::-webkit-scrollbar{display:none}
.review-track>div{flex:0 0 100%;min-width:0;scroll-snap-align:start}
.review-track .row{width:100%;margin:0;border-bottom:none;box-shadow:none}
.remove-sku{flex:0 0 94px;background:var(--action);color:white;scroll-snap-align:end;font-weight:600}
@media(hover:hover) and (pointer:fine){.review-track>div{flex:1}.remove-sku{background:var(--soft);color:var(--red)}}
 .crew{display:flex;gap:6px;overflow:auto;padding:5px 0}
 .crew button{flex:none;padding:6px;border-radius:16px;font-size:13px}
 .crew b{display:grid;place-items:center;margin:auto auto 4px;background:var(--card);border:2px solid var(--line);border-radius:50%;width:46px;height:46px;font-size:17px}
 .crew [aria-pressed=true] b,.bulk button:not(:disabled):last-child{background:var(--action);color:white}
 .wh-card{background:var(--card);border-radius:16px;margin:10px 0;padding:0 10px 8px}
 .wh-card .row{margin:0;padding:10px 0;box-shadow:none;border:0;min-width:0;flex:1}
 .wh-card .tick{padding:0;margin:8px 4px;min-width:24px}
 .sw-order{background:var(--card);position:relative;isolation:isolate;overflow:hidden;border-radius:16px;margin:8px 0;user-select:none;-webkit-user-select:none}
 .sw-order .sw-face{display:block;width:100%;padding:12px 14px;text-align:left;background:var(--card);position:relative;touch-action:pan-y pinch-zoom;transition:transform .26s cubic-bezier(.2,.82,.22,1);color:var(--fg)}
 /* Keep the swipe surface opaque under both Safari and Framework7 press states. */
 #workline .sw-order button.sw-face{opacity:1;scale:none;background-color:var(--card);border-radius:0;-webkit-tap-highlight-color:transparent;z-index:1}
 .sw-face:not(.sw-standard) span{display:flex;justify-content:space-between;align-items:center;gap:8px}
 .sw-face strong{font-size:15px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 .sw-face:not(.sw-standard) b{font-size:14px;white-space:nowrap}
 .sw-face small{display:block;margin:4px 0 0;font-size:13px}
 .sw-tools{opacity:0;pointer-events:none;display:flex;position:absolute;inset:0 auto 0 0}
 .sw-tools.end{left:auto;right:0}
 .sw-tools a,.sw-tools button{display:grid;align-content:center;justify-items:center;gap:5px;width:min(24vw,92px);color:white;background:#0668d6;font-weight:600;font-size:13px;line-height:1.15;text-align:center;padding:3px}
 .sw-order{min-width:0}
 .sw-order .sw-tools{max-width:90%}
 .sw-order .sw-tools>*{min-width:0}
 .sw-tools .sw-history{background:#53607a}
 .sw-tools a{text-decoration:none}
 #workline .sw-order button.sw-standard{min-height:74px;padding:12px;box-shadow:none;margin:0;white-space:normal;width:100%;border:0}
 #workline .sw-order button.sw-standard.row{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
 .sw-standard .grow{min-width:0;overflow-wrap:anywhere}
 .sw-standard .sw-workers{flex-basis:100%}
 .sw-standard .stop-title{display:flex;flex-wrap:wrap}
 .sw-standard p{margin:4px 0}
 .sw-tools button,.sw-tools a{overflow-wrap:anywhere;white-space:normal}
 .sw-tools a svg,.sw-tools button svg{width:21px;height:21px}
 .sw-tools .sw-next{background:#087e59;width:min(32vw,122px)}
 .sw-tools .sw-change{background:#6744c3}
 .sw-tools .sw-remove{background:#d32e3e}
 .sw-order[data-side="1"] .start,.sw-order[data-side="-1"] .end{opacity:1;pointer-events:auto}
 .sw-person{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:8px 12px;border-radius:16px;margin:6px 0;background:var(--card);text-align:left}
 .sw-person b{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:var(--soft)}
 .sw-person[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--red)}
 .sw-person[aria-pressed=true] b{color:white;background:var(--action)}
 @media(prefers-reduced-motion:reduce){.sw-order .sw-face{transition:none}}
 .wh-card .square{display:none}
 .wh-card .btn{min-height:44px;margin:0;padding:8px;font-size:15px}
 .bulk{position:sticky;bottom:var(--dock);z-index:5;display:grid;grid-template-columns:repeat(3,1fr);padding:6px;border-radius:18px;background:var(--card);box-shadow:0 4px 24px #0003}
 .bulk button{min-height:44px;font-size:14px;color:var(--red);border-radius:12px}
 .bulk button:first-child{grid-column:span 3}
 .bulk button:disabled{opacity:.42}
 #invoices{display:none}
 @media print{
 body:has(#invoices)>*:not(#invoices){display:none!important}
 #invoices{display:block;color:black;background:white}
 #invoices article+article{break-before:page}
 #invoices p{color:black;break-inside:avoid}
 }
.lead-chips{display:flex;gap:7px;overflow-x:auto;padding:8px 0;scrollbar-width:none}
.lead-chips button{border:0;flex:none;border-radius:22px;padding:9px 13px;background:var(--card);color:var(--fg);font-size:14px;font-weight:600}
.lead-chips button.chosen{color:white;background:var(--action)}
.lead-bar{display:block;width:100%;height:4px;border-radius:4px;background:var(--line);margin-top:8px;overflow:hidden}
.lead-bar i{display:block;background:var(--action);height:100%;border-radius:4px}
html[data-role="1"] nav button span,html[data-role="3"] nav button span{font-size:clamp(9px,2.65vw,11px);white-space:nowrap;letter-spacing:-.25px}
@media screen{
#workline header.has-back>:is(strong,.badge,.role-button){display:none}
#workline header.has-back .wl-back{position:static;opacity:1;translate:none;background:none;z-index:3;flex:none;padding:0}
#workline header.has-back .wl-caption{display:block;position:static;flex:1;min-width:0;opacity:1;translate:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center;padding-right:6%}
#workline .sw-order button.sw-face{opacity:1!important;filter:none!important;scale:none!important;background:var(--card)!important;isolation:isolate;backface-visibility:hidden;min-height:66px;padding:10px 12px}
#workline .sw-tools{visibility:hidden;z-index:0}
#workline [data-side="1"]>.start,#workline [data-side="-1"]>.end{visibility:visible}
#workline .sw-tools>*{color:white;opacity:1}
#workline .hero{padding:16px;border-radius:20px}
#workline .hero h1{font-size:23px;margin:6px 0 12px}
#workline .box{padding:13px;margin:9px 0}
#workline .box p{margin:6px 0}
#workline .status.moving{color:light-dark(#1457ad,#85beff)}
#workline .status.success{color:var(--ok)}
#workline .status.danger{color:var(--red)}
.trend{display:flex;align-items:end;gap:3px;height:96px;margin:12px 0 6px;border-bottom:1px solid var(--line)}
.trend i{flex:1;max-width:36px;border-radius:3px 3px 0 0;background:var(--red)}
}
/* Approved WorkLine emblem, consistent across roles and themes */
.wl-emblem{display:block;object-fit:contain;flex:none;border-radius:22%;background:#17191b}
#workline .welcome .brand{display:flex;flex-direction:column;align-items:center;gap:12px;background:none;-webkit-text-fill-color:currentColor;color:var(--fg)}
#workline .welcome .brand .wl-emblem{width:112px;height:112px}
#workline header .wl-header-brand{display:flex;align-items:center;gap:7px;min-width:0;font-size:clamp(16px,4.7vw,21px);white-space:nowrap}
#workline header .wl-header-brand .wl-emblem{width:30px;height:30px}
#workline header.has-back .wl-header-brand{display:none}
#workline .wl-word em{color:#e52b30;background:none;-webkit-text-fill-color:currentColor}
@media(max-width:360px){#workline header .wl-header-brand{gap:5px;font-size:16px}#workline header .wl-header-brand .wl-emblem{width:25px;height:25px}}

.inventory .inv-pair,.inv-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.inventory .inv-pair>*{min-width:0}
.inventory .inv-line{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:7px 0;color:var(--sub);font-size:14px}
.inv-line b{color:var(--fg);text-align:right;font-variant-numeric:tabular-nums}
.inventory .inv-check{display:flex;align-items:center;gap:9px;min-height:44px}
.inventory .inv-check input{width:20px;height:20px;accent-color:var(--red)}
.inventory label{margin:10px 0 0}.inventory input,.inventory select{font-size:16px;min-width:0}
.inventory .row{gap:9px}.inventory .row>span:last-child{text-align:right;font-weight:600}
.inventory .inv-pair strong{font-size:21px}
.photo.inv-photo{display:grid;place-items:center;background:var(--surface);color:var(--sub)}.inv-photo svg{width:42px;height:42px}
.inventory [hidden]{display:none!important}
</style>
<style>
.stock-thumb,.stock-thumb .photo{display:grid;place-items:center;flex:none;width:50px;height:50px;border-radius:12px;background:white;overflow:hidden}
.stock-thumb img,.stock-image img{object-fit:contain;width:100%;height:100%;min-height:0}
.stock-image .photo{display:block;width:100%;height:152px;background:white;border-radius:18px;overflow:hidden}
.stock-input,.stock-step{display:flex;align-items:center;gap:8px}
.stock-input{padding:10px 0;border-bottom:1px solid #8883;justify-content:space-between;font-size:14px;overflow-wrap:anywhere}
.stock-input small{display:block;color:var(--sub)}
.inventory .stock-input input{width:72px;margin:0;text-align:center;padding:5px}
.inventory .stock-step input{width:44px;background:transparent}
.inventory .stock-step{gap:0;flex:none;background:var(--surface);border-radius:14px}
.inventory .stock-step button{width:34px;height:44px;font-size:22px;color:var(--red)}
.stock-foot{position:sticky;bottom:0;background:var(--card);padding:5px 0}
.inventory .grow{min-width:0;overflow-wrap:anywhere}
.inventory .box>strong{display:block;font-size:28px;letter-spacing:-.7px;margin:6px 0}
.inventory .sw-order{margin:8px 0}
@media(max-width:370px){.stock-input .stock-thumb{display:none}}
</style><style>
.fin .row .grow{min-width:0;overflow-wrap:anywhere}
.fin .row>span:last-child{max-width:42%;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.fin .inv-line span{overflow-wrap:anywhere}
.fin .inv-line b{flex:none;max-width:60%;overflow-wrap:anywhere}
.fin .box strong{font-size:clamp(21px,6.6vw,32px);overflow-wrap:anywhere}
.fin input,.fin select{width:100%;margin-bottom:8px}
.fin .sw-order{margin:8px 0}
.fin .metricbar{height:6px;border-radius:4px;background:var(--soft);overflow:hidden}
.fin .metricbar i{display:block;height:100%;background:var(--red)}
html[data-role="5"] nav button span,html[data-role="6"] nav button span{font-size:clamp(9px,2.65vw,11px);white-space:nowrap;letter-spacing:-.25px}
.crm .crm-pair{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line);font-size:15px;overflow-wrap:anywhere}.crm-pair b{text-align:right}.crm progress{width:100%;accent-color:var(--red)}.crm :is(img,video){max-width:100%;border-radius:16px}.crm .box{overflow-wrap:anywhere}.crm a{color:var(--red)}.crm [hidden]{display:none!important}.crm select{max-width:100%}.crm label{display:block;margin:10px 0}
</style><link rel="stylesheet" href="./team-ui.css?v=crm38b">
<style>@media screen{
html[data-role] #workline{--dock:calc(10px + env(safe-area-inset-bottom));--rail:0px}
html[data-role] #workline{--wl-brand:#e52b30}
html.dark[data-role] #workline{--bg:#17191b;--card:#222428;--surface:#2b2e33;--line:#ffffff1a;--sub:#c6c9cb;--red:#ff666a;--soft:#362528;--action:#ca2027;--glass:#222428f5}
html[data-role] #workline nav{display:none!important}
html[data-role] #workline header{position:relative;inset:auto;display:flex;flex-direction:row;align-items:center;width:100%;margin:0 auto;padding:calc(env(safe-area-inset-top) + 10px) 16px 10px;height:auto;min-height:54px;border:0;border-bottom:1px solid var(--line);background:var(--card);max-width:760px;flex:none}
html[data-role] #workline header>*{opacity:1;translate:none}
html[data-role] #workline header :is(.role-button,.wl-caption,.badge){display:none}
html[data-role] #workline .sheet-body{max-width:760px;padding:20px clamp(12px,4vw,25px) calc(34px + env(safe-area-inset-bottom))}
html[data-role] #workline .view{margin-left:0}
.repstart{margin-left:auto;display:flex;align-items:center;gap:6px;color:var(--red);font-size:14px;font-weight:600;min-height:40px;padding:0 6px}
.repstart svg{width:18px;height:18px}
html[data-role] #workline .repdesk>small{display:block;color:var(--sub);font-size:11px;font-weight:700;letter-spacing:.11em;text-transform:uppercase;margin:4px 0 10px}
html[data-role] #workline .repgrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:clamp(7px,2.4vw,14px)}
html[data-role] #workline :is(.reptile,.repnext,.represult){background:var(--card);border:1px solid var(--line);border-radius:16px;text-align:left;display:flex;color:var(--fg);transition:transform .16s}
html[data-role] #workline .reptile{grid-column:span 2;position:relative;flex-direction:column;align-items:flex-start;justify-content:flex-end;min-height:110px;padding:clamp(8px,2.6vw,15px);gap:3px}
html[data-role] #workline .reptile:nth-child(n+4){grid-column:span 3;min-height:100px}
html[data-role] #workline :is(.reptile span,.represult-icon){display:grid;place-items:center;width:34px;height:34px;background:var(--surface);color:var(--red);border-radius:10px}
html[data-role] #workline .reptile span{margin-bottom:auto}
html[data-role] #workline :is(.reptile,.represult) svg{width:19px;height:19px}
html[data-role] #workline .reptile em{position:absolute;right:9px;top:11px;color:var(--sub);font-size:12px;font-weight:700;font-style:normal}
html[data-role] #workline .reptile b{margin-top:8px;font-size:clamp(12px,3.55vw,17px);letter-spacing:-.03em;line-height:1.15}
html[data-role] #workline .reptile small{font-size:clamp(10px,2.9vw,13px);color:var(--sub);line-height:1.2}
html[data-role] #workline .repnext{padding:13px 15px;width:100%;align-items:center;margin-bottom:19px;background:var(--wl-brand);border-color:transparent;color:#000}
html[data-role] #workline .repnext :is(small,b){display:block;color:inherit}
html[data-role] #workline .repnext b{margin-top:4px;font-size:17px}
html[data-role] #workline .repnext svg{color:inherit;width:21px;height:21px}
html[data-role] #workline .represult{display:flex;align-items:center;gap:10px;width:100%;padding:11px 12px;margin-top:12px}
html[data-role] #workline .represult :is(b,small){display:block}
html[data-role] #workline .represult small{color:var(--sub);margin-top:3px}
html[data-role] #workline :is(.reptile,.repnext,.represult):active{transform:scale(.97)}
html[data-role] #workline .rep-avatar{display:grid;place-items:center;width:37px;height:37px;border-radius:50%;background:var(--surface);border:1px solid var(--line);color:var(--fg);font-size:13px;font-weight:750}
html[data-role] #workline .rep-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
html[data-role] #workline .repgrid:has(>:nth-child(4):last-child) .reptile{grid-column:span 3}
html[data-role] #workline .desk-links .wl-glyph{color:var(--red);background:var(--surface)}
html[data-role] #workline .desk-links .row{margin-top:10px;border:1px solid var(--line);border-radius:16px}
html[data-role] #workline .reptile :is(b,small){max-width:100%;overflow-wrap:anywhere}
@media(max-width:345px){html[data-role] #workline .repgrid .reptile{grid-column:span 3}html[data-role] #workline .repgrid .reptile:nth-child(5){grid-column:span 6}}
html[data-role] #workline .brand-rate{color:var(--red)}


}

html[data-role] #workline .repgrid.even .reptile{grid-column:span 3;min-height:104px}
html[data-role] #workline .repgrid+.repdesk-label,html[data-role] #workline .repgrid+small{margin-top:22px}
html[data-role] #workline .repgrid .reptile{min-width:0}
html[data-role] #workline .repgrid .reptile b{font-size:clamp(14px,3.8vw,17px)}
html[data-role] #workline .repgrid.odd .reptile:nth-child(-n+3) b{font-size:clamp(12px,3.5vw,16px)}
@media(max-width:345px){html[data-role] #workline .repgrid.odd .reptile:last-child{grid-column:span 6}}
html[data-role="guest"],html[data-role="guest"] #workline{background:var(--bg);width:100%;margin:0;min-height:100vh;min-height:100dvh;padding:0;max-width:none}
html[data-role="guest"] #workline main{display:grid;place-items:center;min-height:100vh;min-height:100dvh;padding:calc(24px + env(safe-area-inset-top)) 24px calc(24px + env(safe-area-inset-bottom));box-sizing:border-box}
html[data-role="guest"] #workline .welcome{width:100%;min-height:0;margin:auto}
html.dark[data-role="guest"]{--bg:#17191b}

#workline .brand-art{display:block;max-width:100%;height:auto;object-fit:contain}
#workline header .brand-art{width:clamp(128px,38vw,168px)}
#workline .welcome .brand-art{width:min(72vw,316px,57vh)}
#workline .welcome .brand{margin-bottom:clamp(24px,5vh,48px)}
#workline .ink-dark,html.dark #workline .ink-light{display:none}
html.dark #workline .ink-dark{display:block}
</style><body id="workline"><form hidden id="exit" method="post" action="./"><input name="csrf" value="<?=$csrf?>"><input name="logout" value="1"></form><main>Загрузка…</main><small style="position:fixed;bottom:env(safe-area-inset-bottom);right:12px;pointer-events:none;color:var(--sub);font-size:11px;z-index:5" id="save-status"></small><dialog id="workline-panel" aria-labelledby="panel-title"><div class="panel-inner"></div></dialog><script src="wl-icons.js?v=__BUILD__"></script><script src="inventory.js?v=__BUILD__"></script><script src="finance.js?v=__BUILD__"></script><script src="crm.js?v=__BUILD__"></script><script src="logistics.js?v=__BUILD__"></script><script src="work.js?v=__BUILD__"></script><script src="runtime.js?v=__BUILD__"></script><script>startLive()</script></body></html>