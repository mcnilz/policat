<?php

final class FrontendQueryCache extends Doctrine_Cache_Db {
  protected function _doSave($id, $data, $lifeTime = false, $saveKey = true) {
    // Two requests can compile the same query after a miss. Keep Doctrine's
    // encoding and expiry semantics, but resolve the key conflict in SQLite.
    $expire = $lifeTime ? date('Y-m-d H:i:s', time() + $lifeTime) : null;
    return $this->getConnection()->exec(
      'INSERT INTO ' . $this->_options['tableName'] . ' (id, data, expire) VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data, expire = excluded.expire',
      [$id, bin2hex(serialize($data)), $expire]
    );
  }
}
