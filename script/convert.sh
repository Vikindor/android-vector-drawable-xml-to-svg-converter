#!/usr/bin/env sh

case $0 in
  /*) SCRIPT_PATH=$0 ;;
  *) SCRIPT_PATH=$PWD/$0 ;;
esac

SCRIPT_DIR=${SCRIPT_PATH%/*}
cd "$SCRIPT_DIR" || exit 1

node convert.js "$@"
status=$?

if [ -t 0 ]; then
  printf "Press Enter to close..."
  read -r _
fi

exit "$status"
