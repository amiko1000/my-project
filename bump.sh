#!/bin/sh
# מוסיף/מעדכן מספר גרסה בקישורים לקבצים, כדי שהדפדפן לא יציג גרסה ישנה מהמטמון
V=$(date +%s)
sed -i -E "s#(style\.css|js/book\.js|js/admin\.js|js/pwa\.js)(\?v=[0-9]+)?\"#\1?v=$V\"#g" index.html admin.html
sed -i -E "s#'\./(store|config|vendor/firebase)\.js(\?v=[0-9]+)?'#'./\1.js?v=$V'#g" js/*.js
echo "version $V"
