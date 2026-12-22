#!/bin/sh
# 每次更新網站前執行一次：替所有程式與樣式加上版本號，學生的瀏覽器才不會新舊檔案混用
cd "$(dirname "$0")" || exit 1
V=$(TZ=Asia/Taipei date +%Y%m%d%H%M)
sed -i -E "s#((src|href)=\"(js|css|cohorts|chapters)/[^\"?]+)(\?v=[0-9]+)?\"#\1?v=$V\"#g" *.html
sed -i -E "s#window.MSV = \"[0-9]*\"#window.MSV = \"$V\"#" cohorts/active.js
echo "版本 $V"
