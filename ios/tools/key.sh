#!/bin/sh
# key.sh <file>: the .p8 in $P8 as a file only we can read. A key pasted on a phone may have
# lost its line breaks or its first and last lines; they are put back.
set -eu
umask 077
{
  echo '-----BEGIN PRIVATE KEY-----'
  printf '%s' "$P8" | sed -e 's/-----[A-Z ]*-----//g' -e 's/\\n//g' | tr -d ' \t\r\n' | fold -w 64
  echo
  echo '-----END PRIVATE KEY-----'
} > "$1"
openssl pkey -in "$1" -noout 2>/dev/null || { echo '::error::ASC_PRIVATE_KEY is not a whole .p8 key: paste all the text of the file'; exit 1; }
