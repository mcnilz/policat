<?php
if (!is_file('/tmp/query-race-inserted')) {
    $cache = Doctrine_Manager::connection()->getAttribute(Doctrine_Core::ATTR_QUERY_CACHE);
    $cache->getConnection()->addListener(new class extends Doctrine_EventListener {
        public function preStmtExecute(Doctrine_Event $event) {
            if (!str_starts_with($event->getQuery(), 'INSERT INTO query_cache') || is_file('/tmp/query-race-inserted')) return;
            // Another writer wins after this request missed, before its insert executes.
            $peer = new PDO('sqlite:/app/cache/query_cache_fe.sqlite');
            $statement = $peer->prepare('INSERT INTO query_cache (id, data, expire) VALUES (?, ?, ?)
                ON CONFLICT(id) DO NOTHING');
            $statement->execute($event->getParams());
            if ($statement->rowCount() === 1) touch('/tmp/query-race-inserted');
        }
    });
}
