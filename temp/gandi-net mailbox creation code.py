#!/usr/bin/env python3
"""
Script to create mailboxes for multiple Gandi domains.
Uses the Gandi API POST endpoint to create mailboxes.
"""
import requests
import time
import secrets
import string

# Configuration
API_KEY = "1687e7b72345425a561c2d9ba7bb98ac8b4ea1ae"    
BASE_URL = "https://api.gandi.net/v5"

# List of domains to process
DOMAINS = [
    "gozengrow.online",
"gozengrow.xyz",
"gozen-content.online",
"gozen-content.tech",
"gozen-content.site",
"gozen-labs.tech",
"gozen-labs.online"
]

# Mailboxes to create - CUSTOMIZE THESE
MAILBOXES_TO_CREATE = [
    {
        "login": "ambi",
        "mailbox_type": "standard",
        "password": "aRoaringkity@10",  # Change this to your desired password
        "aliases": []  # Add aliases if needed, e.g., ["alias1", "alias2"]
    }
]


def generate_secure_password(length=16):
    """Generate a secure random password"""
    alphabet = string.ascii_letters + string.digits + "!@#$%^&*"
    password = ''.join(secrets.choice(alphabet) for _ in range(length))
    return password


def create_mailbox(domain, mailbox_config):
    """Create a mailbox for a domain"""
    url = f"{BASE_URL}/email/mailboxes/{domain}"
    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json"
    }
    
    data = {
        "login": mailbox_config["login"],
        "mailbox_type": mailbox_config["mailbox_type"],
        "password": mailbox_config["password"],
        "aliases": mailbox_config.get("aliases", [])
    }
    
    response = requests.post(url, headers=headers, json=data)
    
    if response.status_code in [200, 201, 202]:
        return True, "Success"
    elif response.status_code == 400:
        return False, "Already exists"
    else:
        return False, f"HTTP {response.status_code}: {response.text}"


def main():
    print("=" * 80)
    print("MAILBOX CREATION SCRIPT")
    print("=" * 80)
    print(f"Total domains: {len(DOMAINS)}")
    print(f"Mailboxes per domain: {len(MAILBOXES_TO_CREATE)}")
    print(f"Mailboxes to create: {', '.join([mb['login'] for mb in MAILBOXES_TO_CREATE])}")
    print("=" * 80)
    
    # Warning message
    print("\n⚠️  WARNING: This will create mailboxes on all domains!")
    response = input("Do you want to continue? (yes/no): ")
    if response.lower() not in ['yes', 'y']:
        print("Aborted.")
        return
    
    print()
    
    total_created = 0
    total_exists = 0
    total_errors = 0
    
    for idx, domain in enumerate(DOMAINS, 1):
        print(f"[{idx}/{len(DOMAINS)}] {domain}")
        
        for mailbox in MAILBOXES_TO_CREATE:
            mailbox_address = f"{mailbox['login']}@{domain}"
            print(f"  📧 Creating {mailbox_address}...")
            
            success, message = create_mailbox(domain, mailbox)
            
            if success:
                print(f"     ✅ Created successfully")
                total_created += 1
            elif "Already exists" in message:
                print(f"     ℹ️  Already exists")
                total_exists += 1
            else:
                print(f"     ❌ Failed: {message}")
                total_errors += 1
        
        print()
        time.sleep(0.3)  # Small delay to avoid rate limiting
    
    # Summary
    print("=" * 80)
    print("SUMMARY")
    print("=" * 80)
    print(f"✅ Successfully created: {total_created}")
    print(f"ℹ️  Already existed: {total_exists}")
    print(f"❌ Errors: {total_errors}")
    print(f"Total operations: {total_created + total_exists + total_errors}")
    print("=" * 80)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Interrupted by user")
        print("Exiting...")
