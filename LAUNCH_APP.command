#!/bin/bash
cd "$(dirname "$0")"
echo "========================================================"
echo " Starting AU Decorating Ltd · Admin Portal & Trade OS "
echo "========================================================"
echo ""
echo "Opening http://localhost:3005 in your browser..."
sleep 1
open "http://localhost:3005"
npm run dev -- -p 3005
