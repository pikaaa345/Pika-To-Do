# Pika Sync Server  Copyright (C) 2026 Pika To-Do contributors
# SPDX-License-Identifier: LicenseRef-PerryLink-AGPLNC-1.0
# PerryLink edition, revised 2026-12-21, version 1.0 only.
# https://github.com/PerryLink/agplnc/blob/main/LICENSE
# See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY.
"""Executed through a verified SSH session as admin; input includes only owner hash."""
import os,sys,subprocess as sp,pathlib,base64,hashlib,ssl,json,ipaddress,socket,time
from pathlib import Path
def command(*args,stdin=None):
 return sp.run(args,input=stdin,stdout=sp.PIPE,stderr=sp.PIPE,check=True,timeout=30).stdout
def install(data):
 assert os.getuid()==0
 ip=str(ipaddress.IPv4Address(data["host"]))
 unit=Path('/etc/systemd/system/pika-sync.service')
 app=Path('/opt/pika-sync');root=Path('/var/lib/pika-sync')
 if any(p.exists() or p.is_symlink() for p in (app,root,unit)):raise RuntimeError("exists")
 with socket.socket() as probe:probe.bind(('',8443))
 command("openssl","version")
 command("python3","-c","import sqlite3,ssl")
 os.umask(0o077)
 app.mkdir(mode=0o755);app.chmod(0o755);root.mkdir(mode=0o700)
 command("useradd","--system","--user-group","--no-create-home","--home-dir",str(root),"--shell","/usr/sbin/nologin","pika-sync")
 src=base64.b64decode(data['service'])
 assert hashlib.sha256(src).hexdigest()==data['digest']
 for name in ('install.py','LICENSE','NOTICE','COPYRIGHT'):
  part=app/name
  part.write_bytes(base64.b64decode(data['sourceFiles'][name],validate=True));part.chmod(0o644)
 file=app/'service.py';file.write_bytes(src);file.chmod(0o644)
 command("openssl","req","-x509","-newkey","rsa:3072","-sha256","-nodes","-days","730","-subj","/CN=Pika Sync","-addext","subjectAltName=IP:"+ip,"-keyout",str(root/'tls.key'),"-out",str(root/'tls.pem'))
 command('chown','-R','pika-sync:pika-sync',str(root))
 command("runuser","-u","pika-sync","--","/usr/bin/python3","-IB",str(file),"init",stdin=data['owner'].encode())
 unit.write_text("""[Unit]
Description=Pika private encrypted sync
After=network-online.target
[Service]
User=pika-sync
Group=pika-sync
ExecStart=/usr/bin/python3 -IB /opt/pika-sync/service.py
WorkingDirectory=/var/lib/pika-sync
UMask=0077
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/pika-sync
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictAddressFamilies=AF_INET AF_UNIX
CapabilityBoundingSet=
MemoryMax=144M
CPUQuota=25%
TasksMax=16
Restart=on-failure
RestartSec=8
StandardOutput=null
StandardError=null
[Install]
WantedBy=multi-user.target
""");unit.chmod(0o644)
 command('systemctl','daemon-reload');command('systemctl','enable','--now','pika-sync.service')
 time.sleep(1)
 command('systemctl','is-active','pika-sync.service')
 return dict(cert=(root/'tls.pem').read_text(),digest=hashlib.sha256(file.read_bytes()).hexdigest())

