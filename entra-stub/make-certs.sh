#!/bin/sh
# Makes a throwaway CA and one certificate for the Entra ID stub and the frontend's HTTPS proxy
# (entra-stub.localhost and localhost), valid for 30 days. Run before starting the stack.
set -eu
cd "$(dirname "$0")"
mkdir -p certs
cd certs
openssl req -x509 -newkey rsa:2048 -sha256 -nodes -days 30 -subj '/CN=Journey test CA' \
  -keyout ca.key -out ca.pem \
  -addext 'basicConstraints=critical,CA:TRUE' -addext 'keyUsage=critical,keyCertSign' 2>/dev/null
openssl req -newkey rsa:2048 -nodes -subj '/CN=localhost' -keyout stub.key -out stub.csr 2>/dev/null
printf 'subjectAltName=DNS:entra-stub.localhost,DNS:localhost\nextendedKeyUsage=serverAuth\n' > ext.cnf
openssl x509 -req -in stub.csr -CA ca.pem -CAkey ca.key -CAcreateserial -days 30 -sha256 \
  -extfile ext.cnf -out stub.pem 2>/dev/null
# The stub reads a PKCS12 keystore; its password only protects this throwaway key.
openssl pkcs12 -export -inkey stub.key -in stub.pem -certfile ca.pem -name entra-stub \
  -passout pass:journey-tests-only -out stub.p12
chmod 644 ca.pem stub.pem stub.key stub.p12
rm -f stub.csr ext.cnf ca.srl
